import { useState, useEffect, useRef } from 'react';
import {
  ChickenProfile,
  ChatMessage,
  VoiceParticipant,
  OnlineGameRoom,
  OnlineGameMode,
} from './types';
import { TitleScreen } from './components/TitleScreen';
import { HatchScreen } from './components/HatchScreen';
import { CoopScreen } from './components/CoopScreen';
import { MinigamesArcade } from './components/MinigamesArcade';
import { OnlineGameArena } from './components/games/OnlineGameArena';
import { ChickenAvatar } from './components/ChickenAvatar';
import { coopSocket } from './utils/coopSocket';
import { generateChickenName } from './utils/coopLogic';
import { Minigame, resolveOnlineMode } from './utils/minigames';
import { sounds, shouldPlayFallbackButtonSound } from './utils/audio';
import { fullscreenManager } from './utils/fullscreen';
import { voiceChat } from './utils/voiceChat';
import { Mic, MicOff, PhoneOff, Users } from 'lucide-react';

type ActiveView = 'title' | 'hatch' | 'coop' | 'minigames' | 'online_game';

export default function App() {
  const [user, setUser] = useState<ChickenProfile>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bawk_user_profile');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // ignore
        }
      }
    }
    return {
      id: `chicken_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: generateChickenName(),
      feathers: 'butter',
      accessory: 'none',
      isUser: true,
      isOnline: true,
      eggs: 4,
      lastActive: Date.now(),
    };
  });

  const [currentView, setCurrentView] = useState<ActiveView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' || params.get('view') === 'coop') {
        return 'coop';
      }
      if (params.get('view') === 'minigames') {
        return 'minigames';
      }
    }
    return 'title';
  });

  const [returnToView, setReturnToView] = useState<ActiveView>('coop');
  const [notification, setNotification] = useState<string | null>(null);

  // Authoritative Online State synced from server.ts WebSocket (plus local 1s cache fallback)
  const [flock, setFlock] = useState<ChickenProfile[]>([{ ...user, isUser: true, isOnline: true }]);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('bawk_messages_cache');
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) return parsed;
        } catch {
          // ignore
        }
      }
    }
    return [];
  });
  const [voiceParticipants, setVoiceParticipants] = useState<VoiceParticipant[]>([]);
  const [rooms, setRooms] = useState<OnlineGameRoom[]>([]);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => fullscreenManager.isFullscreen());

  // Persistent Voice Chat State (stays live across Coop, Minigames, and Online Games!)
  const [isInVoiceChat, setIsInVoiceChat] = useState<boolean>(false);
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState<boolean>(false);
  const [voiceNowMs, setVoiceNowMs] = useState<number>(() => Date.now());
  const isInVoiceChatRef = useRef<boolean>(false);
  isInVoiceChatRef.current = isInVoiceChat;

  useEffect(() => {
    return fullscreenManager.subscribe((active) => setIsFullscreen(active));
  }, []);

  // 1-Second Auto-Save to localStorage for profile & recent chat messages
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        localStorage.setItem('bawk_user_profile', JSON.stringify(user));
        localStorage.setItem('bawk_messages_cache', JSON.stringify(messages.slice(-150)));
      } catch {
        // ignore quota errors
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [user, messages]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('bawk_user_profile', JSON.stringify(user));
    }
  }, [user]);

  // Tick live timer every second while any voice session is active
  const hasActiveVoiceInvite = messages.some(
    (m) => m.type === 'voice_invite' && m.voiceStatus !== 'ended'
  );
  useEffect(() => {
    if (!isInVoiceChat && voiceParticipants.length === 0 && !hasActiveVoiceInvite) return;
    setVoiceNowMs(Date.now());
    const id = setInterval(() => setVoiceNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isInVoiceChat, voiceParticipants.length, hasActiveVoiceInvite]);

  // Stop voice cleanly only on page unload
  useEffect(() => {
    const handleUnload = () => {
      if (isInVoiceChatRef.current) {
        voiceChat.stop();
        coopSocket.send({ type: 'voice:leave', id: user.id });
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [user.id]);

  // Global Button Sound & Haptic Vibration across every button in the app
  useEffect(() => {
    const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

    const handleGlobalButtonClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button, [role="button"]') as HTMLButtonElement | null;
      if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;

      btn.classList.remove('bawk-btn-vibrate');
      void btn.offsetWidth;
      btn.classList.add('bawk-btn-vibrate');
      const prevTimer = timers.get(btn);
      if (prevTimer) clearTimeout(prevTimer);
      timers.set(
        btn,
        setTimeout(() => {
          btn.classList.remove('bawk-btn-vibrate');
        }, 180)
      );

      if (shouldPlayFallbackButtonSound(sounds.getLastPlayedAt(), performance.now())) {
        sounds.playButtonClick();
      }
    };

    document.addEventListener('click', handleGlobalButtonClick);
    return () => {
      document.removeEventListener('click', handleGlobalButtonClick);
    };
  }, []);

  // Connect WebSocket once with user profile and subscribe to server events
  useEffect(() => {
    coopSocket.connect(user);

    const unsubInit = coopSocket.onInit((payload) => {
      if (Array.isArray(payload.flock) && payload.flock.length > 0) {
        setFlock(payload.flock);
      }
      if (Array.isArray(payload.messages)) {
        setMessages(payload.messages);
        localStorage.setItem('bawk_messages_cache', JSON.stringify(payload.messages));
      }
      if (Array.isArray(payload.voiceParticipants)) {
        setVoiceParticipants(payload.voiceParticipants);
      }
      if (Array.isArray(payload.rooms)) {
        setRooms(payload.rooms);
      }
    });

    const unsubFlock = coopSocket.onFlockSync((nextFlock) => {
      setFlock(nextFlock);
    });

    const unsubMsg = coopSocket.onMessage((msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });

    const unsubMsgUpdate = coopSocket.onMessageUpdate((updatedMsg) => {
      setMessages((prev) => prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m)));
    });

    const unsubVoice = coopSocket.onVoiceSync((participants) => {
      setVoiceParticipants(participants);
    });

    const unsubRooms = coopSocket.onRoomsSync((nextRooms) => {
      setRooms(nextRooms);
    });

    const unsubRoom = coopSocket.onRoomSync((updatedRoom) => {
      setRooms((prev) => {
        const exists = prev.some((r) => r.roomId === updatedRoom.roomId);
        if (!exists) return [...prev, updatedRoom];
        return prev.map((r) => (r.roomId === updatedRoom.roomId ? updatedRoom : r));
      });
    });

    const unsubConn = coopSocket.onConnectionChange((connected) => {
      setIsConnected(connected);
    });

    return () => {
      unsubInit();
      unsubFlock();
      unsubMsg();
      unsubMsgUpdate();
      unsubVoice();
      unsubRooms();
      unsubRoom();
      unsubConn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Join flock when user enters active coop, minigames (with voice/coop), or game views
  useEffect(() => {
    if (currentView === 'coop' || currentView === 'online_game') {
      coopSocket.updateProfile({ ...user, isOnline: true, lastActive: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView]);

  const handleStartVoiceChat = async () => {
    sounds.playCluck();
    const success = await voiceChat.startMicrophone((speaking) => {
      setIsUserSpeaking(speaking);
      coopSocket.send({
        type: 'voice:state',
        id: user.id,
        isMuted: isMicMuted,
        isSpeaking: speaking,
      });
    });

    if (success) {
      setIsInVoiceChat(true);
      const myParticipant: VoiceParticipant = {
        id: user.id,
        name: user.name,
        feathers: user.feathers,
        accessory: user.accessory,
        isMuted: isMicMuted,
        isSpeaking: false,
      };
      coopSocket.send({ type: 'voice:join', participant: myParticipant });
    }
  };

  const handleToggleMic = () => {
    sounds.playPeck();
    const newMuted = !isMicMuted;
    setIsMicMuted(newMuted);
    voiceChat.setMuted(newMuted);
    coopSocket.send({
      type: 'voice:state',
      id: user.id,
      isMuted: newMuted,
      isSpeaking: false,
    });
  };

  const handleLeaveVoiceChat = () => {
    sounds.playPeck();
    voiceChat.stop();
    setIsInVoiceChat(false);
    setIsUserSpeaking(false);
    coopSocket.send({
      type: 'voice:leave',
      id: user.id,
    });
  };

  const handleHatch = (profile: ChickenProfile) => {
    setUser(profile);
    coopSocket.updateProfile(profile);
    setCurrentView('coop');
    setNotification(null);
  };

  const handleLeaveCoop = () => {
    if (isInVoiceChat) {
      voiceChat.stop();
      setIsInVoiceChat(false);
      setIsUserSpeaking(false);
      coopSocket.send({ type: 'voice:leave', id: user.id });
    }
    coopSocket.send({ type: 'coop:leave', id: user.id });
    setCurrentView('title');
  };

  const handleAutoLogout = (reason: string) => {
    setCurrentView('title');
    setNotification(reason);
    setUser((prev) => ({ ...prev, isOnline: false }));
  };

  const handleOpenMinigames = () => {
    setReturnToView(currentView === 'title' ? 'title' : 'coop');
    setCurrentView('minigames');
  };

  const handleAwardEggs = (count: number) => {
    setUser((prev) => {
      const updated = { ...prev, eggs: (prev.eggs || 0) + count };
      localStorage.setItem('bawk_user_profile', JSON.stringify(updated));
      coopSocket.updateProfile(updated);
      return updated;
    });
  };

  const handleStartOnlineGame = (params: {
    gameId: string;
    gameTitle: string;
    gameIcon: string;
    mode: OnlineGameMode;
    maxPlayers: number;
  }) => {
    const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    coopSocket.createGameRoom({
      roomId,
      ...params,
      host: user,
    });
    setReturnToView('coop');
    setActiveRoomId(roomId);
    setCurrentView('online_game');
  };

  const handleStartOnlineFromArcade = (game: Minigame, maxPlayers: number) => {
    handleStartOnlineGame({
      gameId: game.id,
      gameTitle: game.title,
      gameIcon: game.icon,
      mode: resolveOnlineMode(game),
      maxPlayers,
    });
  };

  const handleJoinGameRoom = (roomId: string) => {
    coopSocket.joinGameRoom(roomId, user);
    setReturnToView('coop');
    setActiveRoomId(roomId);
    setCurrentView('online_game');
  };

  const activeRoom = activeRoomId ? rooms.find((r) => r.roomId === activeRoomId) : undefined;
  const showPersistentInGameVoiceBar =
    isInVoiceChat && (currentView === 'minigames' || currentView === 'online_game');

  return (
    <main
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className={`${
        isFullscreen ? 'fixed inset-0 z-50 w-screen h-screen' : 'w-full h-screen'
      } overflow-hidden bg-[#FDF8EB] text-[#2B1E16] flex flex-col`}
    >
      {notification && currentView !== 'coop' && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#FFF3D6] rounded-2xl comic-border comic-shadow p-3.5 px-6 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 max-w-md text-center">
          <span className="text-xl">💤</span>
          <p className="text-xs sm:text-sm font-nunito font-extrabold text-[#2B1E16]">
            {notification}
          </p>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="p-1 rounded-full hover:bg-black/10 text-xs font-bold"
            aria-label="Close notification"
          >
            ✕
          </button>
        </div>
      )}

      {/* Persistent Active Voice Chat Bar Inside Minigames & Online Arena */}
      {showPersistentInGameVoiceBar && (
        <div
          data-testid="in-game-voice-bar"
          className="bg-[#E8F8F0] border-b-[2.5px] border-[#2B1E16] px-4 py-1.5 flex items-center justify-between gap-3 shrink-0 z-30"
        >
          <div className="flex items-center gap-2.5 overflow-x-auto">
            <div className="flex items-center gap-1.5 font-chewy text-sm text-[#27AE60] shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-pulse" />
              <Users className="w-4 h-4" />
              <span>In-Game Voice ({voiceParticipants.length || 1}):</span>
            </div>
            <div className="flex items-center gap-1.5">
              {voiceParticipants.map((p) => {
                const speaking = p.id === user.id ? isUserSpeaking : p.isSpeaking;
                const muted = p.id === user.id ? isMicMuted : p.isMuted;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-xl comic-border bg-white ${
                      speaking ? 'ring-2 ring-[#2ECC71]' : ''
                    }`}
                  >
                    <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="xs" />
                    <span className="text-[11px] font-nunito font-black max-w-[75px] truncate">
                      {p.name}
                    </span>
                    {muted && <MicOff className="w-3 h-3 text-[#DE3C4B]" />}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`comic-btn p-1.5 rounded-xl comic-border text-white cursor-pointer ${
                isMicMuted ? 'bg-[#FF4757]' : 'bg-[#2ECC71]'
              }`}
              aria-label={isMicMuted ? 'Unmute in-game mic' : 'Mute in-game mic'}
            >
              {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleLeaveVoiceChat}
              className="comic-btn flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#DE3C4B] text-white comic-border font-nunito font-extrabold text-xs cursor-pointer"
              aria-label="Leave in-game voice call"
            >
              <PhoneOff className="w-3.5 h-3.5" /> Leave Voice
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-hidden">
        {currentView === 'title' && (
          <TitleScreen
            user={user}
            onEnterCoop={() => setCurrentView('coop')}
            onChangeAvatar={() => setCurrentView('hatch')}
            onOpenMinigames={handleOpenMinigames}
          />
        )}

        {currentView === 'hatch' && (
          <HatchScreen
            onHatch={handleHatch}
            initialProfile={user}
            onBack={() => setCurrentView('title')}
          />
        )}

        {currentView === 'coop' && (
          <CoopScreen
            user={user}
            flock={flock}
            messages={messages}
            voiceParticipants={voiceParticipants}
            rooms={rooms}
            isConnected={isConnected}
            isInVoiceChat={isInVoiceChat}
            isMicMuted={isMicMuted}
            isUserSpeaking={isUserSpeaking}
            voiceNowMs={voiceNowMs}
            onStartVoiceChat={handleStartVoiceChat}
            onToggleMic={handleToggleMic}
            onLeaveVoiceChat={handleLeaveVoiceChat}
            onLeaveCoop={handleLeaveCoop}
            onAutoLogout={handleAutoLogout}
            onOpenMinigames={handleOpenMinigames}
            onOpenAvatarChange={() => setCurrentView('hatch')}
            onStartOnlineGame={handleStartOnlineGame}
            onJoinGameRoom={handleJoinGameRoom}
          />
        )}

        {currentView === 'minigames' && (
          <MinigamesArcade
            user={user}
            onClose={() => setCurrentView(returnToView)}
            onStartOnlineRoom={handleStartOnlineFromArcade}
            onAwardEggs={handleAwardEggs}
          />
        )}

        {currentView === 'online_game' && activeRoom && (
          <OnlineGameArena
            room={activeRoom}
            user={user}
            onClose={() => setCurrentView('coop')}
          />
        )}

        {currentView === 'online_game' && !activeRoom && (
          <div className="h-full flex flex-col items-center justify-center coop-dots-pattern p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <h2 className="font-chewy text-2xl mb-2">Connecting to Online Lobby...</h2>
              <p className="text-xs font-nunito font-bold text-[#7A675B] mb-4">
                Joining Bawk Club match server...
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('coop')}
                className="comic-btn px-5 py-2 rounded-xl bg-[#DE3C4B] text-white comic-border font-chewy text-base cursor-pointer"
              >
                Back to Coop Chat
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
