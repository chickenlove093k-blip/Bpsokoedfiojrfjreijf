import React, { useState, useEffect, useRef } from 'react';
import {
  ChickenProfile,
  ChatMessage,
  UploadedFile,
  SoundBurstType,
  VoiceParticipant,
  OnlineGameRoom,
  OnlineGameMode,
} from '../types';
import { ChickenAvatar } from './ChickenAvatar';
import { FullscreenButton } from './FullscreenButton';
import { SoundBurstSticker } from './SoundBurstSticker';
import { FileAttachmentCard } from './FileAttachmentCard';
import { calculateEggGain, formatVoiceDuration, CHICKEN_REACTIONS } from '../utils/coopLogic';
import { tokenizeWebsiteLinks, inspectFileBytes } from '../utils/fileSecurity';
import { FileInspectModal } from './FileInspectModal';
import { sounds } from '../utils/audio';
import { coopSocket } from '../utils/coopSocket';
import {
  Paperclip,
  Volume2,
  VolumeX,
  LogOut,
  X,
  Menu,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Users,
  Gamepad2,
} from 'lucide-react';

interface CoopScreenProps {
  user: ChickenProfile;
  flock: ChickenProfile[];
  messages: ChatMessage[];
  voiceParticipants: VoiceParticipant[];
  rooms: OnlineGameRoom[];
  isConnected: boolean;
  isInVoiceChat: boolean;
  isMicMuted: boolean;
  isUserSpeaking: boolean;
  voiceNowMs: number;
  onStartVoiceChat: () => void;
  onToggleMic: () => void;
  onLeaveVoiceChat: () => void;
  onLeaveCoop: () => void;
  onAutoLogout: (reason: string) => void;
  onOpenMinigames: () => void;
  onOpenAvatarChange: () => void;
  onStartOnlineGame: (params: {
    gameId: string;
    gameTitle: string;
    gameIcon: string;
    mode: OnlineGameMode;
    maxPlayers: number;
  }) => void;
  onJoinGameRoom: (roomId: string) => void;
}

export const CoopScreen: React.FC<CoopScreenProps> = ({
  user,
  flock,
  messages,
  voiceParticipants,
  rooms,
  isConnected,
  isInVoiceChat,
  isMicMuted,
  isUserSpeaking,
  voiceNowMs,
  onStartVoiceChat,
  onToggleMic,
  onLeaveVoiceChat,
  onLeaveCoop,
  onOpenMinigames,
  onOpenAvatarChange,
  onStartOnlineGame,
  onJoinGameRoom,
}) => {
  const [inputText, setInputText] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bawk_draft_message') || '';
    }
    return '';
  });
  const [isMuted, setIsMuted] = useState<boolean>(sounds.getMuted());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [pendingFile, setPendingFile] = useState<UploadedFile | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [inspectingFile, setInspectingFile] = useState<UploadedFile | null>(null);
  const [showGameLauncher, setShowGameLauncher] = useState<boolean>(false);
  const [launchMaxPlayers, setLaunchMaxPlayers] = useState<number>(24);

  // Tab Leave / Visibility Napping State
  const [isNapping, setIsNapping] = useState<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const serverMe = flock.find((c) => c.id === user.id);
  const userEggs = serverMe ? serverMe.eggs : user.eggs || 4;

  // 1-Second Auto-Save for message draft
  useEffect(() => {
    const id = setInterval(() => {
      try {
        localStorage.setItem('bawk_draft_message', inputText);
      } catch {
        // ignore
      }
    }, 1000);
    return () => clearInterval(id);
  }, [inputText]);

  // Scroll to bottom on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingFile]);

  // Tab Leave / Visibility Detection: Auto Nap ONLY happens when tab is hidden or user leaves
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isHidden = document.visibilityState === 'hidden';
      setIsNapping(isHidden);
      coopSocket.send({
        type: 'coop:status',
        id: user.id,
        isOnline: !isHidden,
      });
    };

    const handleBeforeUnload = () => {
      coopSocket.send({
        type: 'coop:status',
        id: user.id,
        isOnline: false,
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, [user.id]);

  // Audio Toggle
  const handleToggleMute = () => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
  };

  // Tap-to-upload handler: clicking paperclip opens file picker directly
  const handleTriggerFileInput = () => {
    sounds.playPeck();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    await processFile(file);
    inputEl.value = '';
  };

  const processFile = async (file: File) => {
    setUploadError(null);
    setIsUploadingFile(true);
    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      const securityReport = inspectFileBytes(
        {
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
        },
        bytes
      );

      const isSandbox =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('sandbox') === '1';
      const res = await fetch(
        `/api/upload?name=${encodeURIComponent(file.name)}${isSandbox ? '&sandbox=1' : ''}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
          body: bytes,
        }
      );

      let fileUrl = '';
      let uploadedId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      if (res.ok) {
        const data = await res.json();
        fileUrl = data.url;
        uploadedId = data.id || uploadedId;
      } else {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'Upload failed (max 50 MB)');
      }

      sounds.playUploadDing();
      const uploadedFile: UploadedFile = {
        id: uploadedId,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        dataUrl: fileUrl,
        uploadedAt: Date.now(),
        securityReport,
      };
      setPendingFile(uploadedFile);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload file. Try a smaller file.');
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Send message via online WebSocket
  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();

    if (!inputText.trim() && !pendingFile) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (pendingFile) {
      sounds.playEggPop();

      const newFileMsg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: user.id,
        senderName: user.name,
        senderFeathers: user.feathers,
        senderAccessory: user.accessory,
        isUser: true,
        timestamp: timeStr,
        type: 'file',
        content: inputText.trim() || `Shared a file: ${pendingFile.name}`,
        file: pendingFile,
      };

      coopSocket.send({ type: 'chat:send', message: newFileMsg });
      setPendingFile(null);
      setInputText('');
      localStorage.removeItem('bawk_draft_message');
      return;
    }

    if (inputText.trim()) {
      sounds.playCluck();

      const newTextMsg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: user.id,
        senderName: user.name,
        senderFeathers: user.feathers,
        senderAccessory: user.accessory,
        isUser: true,
        timestamp: timeStr,
        type: 'text',
        content: inputText.trim(),
      };

      coopSocket.send({ type: 'chat:send', message: newTextMsg });
      setInputText('');
      localStorage.removeItem('bawk_draft_message');
    }
  };

  // Send preset reaction or sound burst
  const handleSendReaction = (reaction: { text: string; burst?: SoundBurstType }) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (reaction.burst) {
      switch (reaction.burst) {
        case 'BAWK!':
          sounds.playBawk();
          break;
        case 'CLUCK':
          sounds.playCluck();
          break;
        case 'HONK':
          sounds.playHonk();
          break;
        case 'PECK PECK':
          sounds.playPeck();
          break;
        default:
          sounds.playBawk();
      }

      const burstMsg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: user.id,
        senderName: user.name,
        senderFeathers: user.feathers,
        senderAccessory: user.accessory,
        isUser: true,
        timestamp: timeStr,
        type: 'sound_burst',
        soundBurstStyle: reaction.burst,
        content: reaction.burst,
      };

      coopSocket.send({ type: 'chat:send', message: burstMsg });
    } else {
      sounds.playCluck();
      calculateEggGain('chat');

      const chatMsg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: user.id,
        senderName: user.name,
        senderFeathers: user.feathers,
        senderAccessory: user.accessory,
        isUser: true,
        timestamp: timeStr,
        type: 'text',
        content: reaction.text,
      };

      coopSocket.send({ type: 'chat:send', message: chatMsg });
    }
  };

  const handleToggleChickenReaction = (messageId: string, emoji: string) => {
    sounds.playPeck();
    coopSocket.reactToMessage(messageId, emoji, user.id);
  };

  const renderMessageContent = (content: string) => {
    const tokens = tokenizeWebsiteLinks(content);
    return tokens.map((seg, idx) =>
      seg.type === 'link' && seg.href ? (
        <a
          key={idx}
          href={seg.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-lg bg-[#FFF3D6] hover:bg-[#FFCE54] border-2 border-[#2B1E16] text-[#1565C0] font-black underline decoration-2 underline-offset-2 align-baseline transition-colors"
        >
          <span>🌐</span>
          <span>{seg.value}</span>
        </a>
      ) : (
        <React.Fragment key={idx}>{seg.value}</React.Fragment>
      )
    );
  };

  const renderMessageReactionsBar = (msg: ChatMessage, alignRight: boolean) => {
    const entries = Object.entries(msg.reactions || {}).filter(([, ids]) => ids.length > 0);
    return (
      <div className={`mt-1.5 flex flex-wrap items-center gap-1 ${alignRight ? 'justify-end' : 'justify-start'}`}>
        {entries.map(([emoji, ids]) => {
          const iReacted = ids.includes(user.id);
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => handleToggleChickenReaction(msg.id, emoji)}
              className={`comic-btn px-2 py-0.5 rounded-full comic-border text-xs font-nunito font-black flex items-center gap-1 cursor-pointer ${
                iReacted ? 'bg-[#FFCE54] text-[#2B1E16]' : 'bg-white text-[#2B1E16]'
              }`}
              aria-label={`Reaction ${emoji} count ${ids.length}`}
            >
              <span>{emoji}</span>
              <span>{ids.length}</span>
            </button>
          );
        })}

        {/* Quick Chicken Icon Reaction Picker Strip */}
        <div className="flex items-center gap-0.5 bg-white/80 rounded-full border border-[#2B1E16]/30 px-1 py-0.5">
          {CHICKEN_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleToggleChickenReaction(msg.id, emoji)}
              className="hover:scale-125 transition-transform px-1 text-xs cursor-pointer"
              aria-label={`React with ${emoji}`}
              title={`React ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const PRESET_REACTIONS: { text: string; burst?: SoundBurstType }[] = [
    { text: 'BAWK!', burst: 'BAWK!' },
    { text: 'CLUCK', burst: 'CLUCK' },
    { text: 'HONK', burst: 'HONK' },
    { text: 'PECK PECK', burst: 'PECK PECK' },
    { text: 'EGGCELLENT', burst: 'EGGCELLENT' },
    { text: 'COOP DOWN', burst: 'COOP DOWN' },
    { text: 'Who wants seeds?' },
    { text: 'Good morning, flock!' },
    { text: 'Seed party! 🌽' },
    { text: 'Cuddle chicks! 🐣' },
  ];

  const activeChickensCount = flock.filter((c) => c.isOnline).length;
  const totalBawksCount = messages.filter((m) => m.type !== 'system').length;

  return (
    <div
      className="flex h-screen w-full bg-[#FDF8EB] overflow-hidden select-none"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden Native File Input for Tap-to-Upload */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
        aria-label="Upload file into the coop"
      />

      {/* Drag & Drop Visual Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-50 bg-[#FFCE54]/85 backdrop-blur-xs flex flex-col items-center justify-center p-8 pointer-events-none animate-in fade-in">
          <div className="p-8 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg text-center flex flex-col items-center max-w-md">
            <div className="w-20 h-20 rounded-full bg-[#FFF3D6] comic-border flex items-center justify-center mb-4">
              <Paperclip className="w-10 h-10 text-[#DE3C4B] animate-bounce" />
            </div>
            <h3 className="text-2xl font-chewy text-[#2B1E16] mb-2">Drop your file into the coop!</h3>
            <p className="text-sm font-nunito font-bold text-[#7A675B]">
              Drop images, audio, documents, or seeds to share with the flock.
            </p>
          </div>
        </div>
      )}

      {/* LEFT SIDEBAR: The Flock (Real users only, no robot users!) */}
      <div
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 sm:w-80 bg-[#FF6B4A] flex flex-col transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } border-r-[3px] border-[#2B1E16]`}
      >
        {/* Sidebar Header Brand Lockup (Matches Screenshots 2 & 3) */}
        <div className="p-4 border-b-[2.5px] border-[#2B1E16] bg-[#FF6B4A] flex items-center justify-between">
          <div className="bg-[#DE3C4B] rounded-2xl comic-border comic-shadow-sm px-4 py-2 flex items-center gap-2.5">
            <ChickenAvatar feathers="butter" accessory="none" size="sm" />
            <span className="text-xl font-chewy text-white tracking-wider leading-none">BAWK CLUB</span>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-xl bg-white comic-border text-[#2B1E16] cursor-pointer"
            aria-label="Close flock sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Title */}
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <span className="font-chewy text-xl text-[#2B1E16] tracking-wide">
            The flock ({flock.length})
          </span>
          <span className="text-xs font-nunito font-black bg-[#FFF3D6] px-2 py-0.5 rounded-full comic-border text-[#2B1E16]">
            {activeChickensCount} online
          </span>
        </div>

        {/* Minigames Arcade Shortcut Button */}
        <div className="px-4 pb-2">
          <button
            type="button"
            onClick={() => onOpenMinigames?.()}
            className="comic-btn w-full bg-[#FFCE54] hover:bg-[#FFC024] rounded-xl comic-border comic-shadow-sm py-2 px-3 flex items-center justify-center gap-2 font-chewy text-sm text-[#2B1E16] cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4 text-[#DE3C4B]" />
            <span>Play Minigames (100+)</span>
          </button>
        </div>

        {/* Scrollable Chickens List (Only Real Chickens) */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2.5">
          {flock.map((chicken) => {
            const isMe = chicken.id === user.id;
            const online = isMe ? !isNapping : chicken.isOnline;

            return (
              <div
                key={chicken.id}
                className={`rounded-2xl comic-border p-3 flex items-center gap-3 transition-colors ${
                  isMe
                    ? 'bg-[#FFCE54] comic-shadow-sm'
                    : 'bg-[#FFFDF7] hover:bg-[#FFF9EE]'
                }`}
              >
                <div className="relative shrink-0">
                  <ChickenAvatar
                    feathers={chicken.feathers}
                    accessory={chicken.accessory}
                    size="md"
                  />
                  {/* Status dot: Green when active, gray when napping (closed tab / switched away) */}
                  <div
                    className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#2B1E16] ${
                      online ? 'bg-[#2ECC71]' : 'bg-[#95A5A6]'
                    }`}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-chewy text-base sm:text-lg text-[#2B1E16] truncate leading-tight">
                    {chicken.name} {isMe && <span className="text-xs font-nunito font-black text-[#DE3C4B]">(you)</span>}
                  </div>
                  <div className="text-xs font-nunito font-extrabold text-[#7A675B] flex items-center gap-1.5">
                    <span>{online ? 'Active now' : 'Napping'}</span>
                    <span>·</span>
                    <span>🥚 {isMe ? userEggs : chicken.eggs}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Current User Bar with Leave button & Status */}
        <div className="p-4 border-t-[2.5px] border-[#2B1E16] bg-[#FFCE54]">
          <div className="flex items-center justify-between gap-3">
            <div
              onClick={() => onOpenAvatarChange?.()}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-90"
              title="Click to customize avatar"
            >
              <ChickenAvatar feathers={user.feathers} accessory={user.accessory} size="md" />
              <div className="min-w-0">
                <div className="font-chewy text-base text-[#2B1E16] truncate leading-tight">
                  {user.name}
                </div>
                <div className="text-[11px] font-nunito font-bold text-[#6D4C41]">
                  {isNapping ? '💤 Napping' : '🟢 Active in Coop'} · 🥚 {userEggs} eggs
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onLeaveCoop}
              className="comic-btn bg-white hover:bg-[#FFF4E0] rounded-xl comic-border comic-shadow-sm px-3.5 py-1.5 font-nunito font-black text-xs text-[#2B1E16] flex items-center gap-1 shrink-0 cursor-pointer"
              aria-label="Leave the coop"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave
            </button>
          </div>

          {/* Maker Attribution */}
          <div className="mt-2.5 pt-2 border-t border-[#2B1E16]/15 text-center">
            <span className="text-[11px] font-nunito font-black text-[#2B1E16]/80">
              Made by <strong className="text-[#DE3C4B]">Jesse Belk</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
        />
      )}

      {/* MAIN COOP CHAT STREAM */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#FDF8EB]">
        {/* Header Bar */}
        <header className="min-h-16 py-2 px-3 sm:px-6 bg-[#FFFDF7] border-b-[2.5px] border-[#2B1E16] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl bg-[#FFF3D6] comic-border text-[#2B1E16] shrink-0 cursor-pointer"
              aria-label="Open flock list"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-chewy text-[#2B1E16] leading-none flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
                <span>The Coop</span>
                <span
                  className={`text-[10px] font-nunito font-black px-2 py-0.5 rounded-full comic-border ${
                    isConnected ? 'bg-[#2ECC71] text-white' : 'bg-[#FFCE54] text-[#2B1E16]'
                  }`}
                >
                  {isConnected ? 'ONLINE' : 'SYNCING'}
                </span>
              </h1>
              <p className="text-[11px] sm:text-xs font-nunito font-bold text-[#7A675B] mt-0.5 truncate">
                {activeChickensCount} active · {flock.length} chicken{flock.length !== 1 ? 's' : ''} · {totalBawksCount} bawks
              </p>
            </div>
          </div>

          {/* Header Action Tools */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Start Online Game Directly in Chat */}
            <button
              type="button"
              onClick={() => {
                sounds.playPop();
                setShowGameLauncher((v) => !v);
              }}
              className="comic-btn flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border comic-shadow-sm font-chewy text-xs sm:text-base cursor-pointer"
              aria-label="Start Online Game in Chat"
              title="Start Online Game in Chat (Up to 24 Players)"
            >
              <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Start Online Game</span>
              <span className="sm:hidden">Play</span>
            </button>

            {/* Open 100+ Minigames Catalog */}
            <button
              type="button"
              onClick={() => onOpenMinigames()}
              className="comic-btn hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFCE54] hover:bg-[#FFC024] text-[#2B1E16] comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
              aria-label="Play 100+ Minigames"
              title="Browse 100+ Minigames"
            >
              <span>100+ Games</span>
            </button>

            {/* Start / Join Voice Chat Button */}
            {!isInVoiceChat ? (
              <button
                type="button"
                onClick={onStartVoiceChat}
                className="comic-btn flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border comic-shadow-sm font-chewy text-xs sm:text-base cursor-pointer"
                aria-label="Start Voice Chat in Coop"
                title="Start Voice Chat"
              >
                <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Voice Chat</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-[#2ECC71]/15 border-2 border-[#2ECC71] px-2 py-1 rounded-xl">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-pulse" />
                <span className="text-xs font-nunito font-black text-[#27AE60] hidden sm:inline">Voice Connected</span>
              </div>
            )}

            {/* Audio Effects Toggle */}
            <button
              type="button"
              onClick={handleToggleMute}
              className="comic-btn w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#FFF3D6] hover:bg-[#FFE8B3] comic-border flex items-center justify-center text-[#2B1E16] cursor-pointer"
              aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#DE3C4B]" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2ECC71]" />}
            </button>

            {/* Full Screen View Toggle */}
            <FullscreenButton />

            {/* Egg Counter Badge */}
            <div className="bg-[#FFCE54] px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl comic-border comic-shadow-sm flex items-center gap-1">
              <span className="text-xs sm:text-sm">🥚</span>
              <span className="font-chewy text-xs sm:text-base text-[#2B1E16]">{userEggs}</span>
            </div>
          </div>
        </header>

        {/* ACTIVE VOICE CHAT BAR (When user is in voice call) */}
        {isInVoiceChat && (
          <div className="bg-[#E8F8F0] border-b-[2.5px] border-[#2B1E16] px-4 py-2 flex items-center justify-between gap-3 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3 overflow-x-auto py-1">
              <div className="flex items-center gap-1.5 font-chewy text-[#2B1E16] text-sm shrink-0">
                <Users className="w-4 h-4 text-[#27AE60]" />
                <span>Voice ({voiceParticipants.length || 1}):</span>
              </div>

              {/* Participant Avatars with speaking indicator ring */}
              <div className="flex items-center gap-2">
                {voiceParticipants.map((p) => {
                  const isMe = p.id === user.id;
                  const speaking = isMe ? isUserSpeaking : p.isSpeaking;
                  const muted = isMe ? isMicMuted : p.isMuted;

                  return (
                    <div
                      key={p.id}
                      className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-xl comic-border bg-white transition-all ${
                        speaking ? 'ring-3 ring-[#2ECC71] scale-105' : ''
                      }`}
                    >
                      <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="xs" />
                      <span className="text-xs font-nunito font-black text-[#2B1E16] max-w-[80px] truncate">
                        {p.name}
                      </span>
                      {muted && <MicOff className="w-3 h-3 text-[#DE3C4B]" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mic controls & Leave Voice button */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleMic}
                className={`comic-btn p-2 rounded-xl comic-border flex items-center justify-center cursor-pointer transition-colors ${
                  isMicMuted
                    ? 'bg-[#FF4757] text-white'
                    : 'bg-[#2ECC71] text-white hover:bg-[#27AE60]'
                }`}
                aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
                title={isMicMuted ? 'Unmute mic' : 'Mute mic'}
              >
                {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onLeaveVoiceChat}
                className="comic-btn flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-nunito font-extrabold text-xs cursor-pointer"
                aria-label="Leave voice chat"
              >
                <PhoneOff className="w-3.5 h-3.5" /> Leave Voice
              </button>
            </div>
          </div>
        )}

        {/* Quick Online Game Launcher Drawer (Start 2-to-24 Player Games in Chat!) */}
        {showGameLauncher && (
          <div className="bg-[#FFF3D6] border-b-[2.5px] border-[#2B1E16] px-4 py-3 animate-in slide-in-from-top-2 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <h3 className="font-chewy text-base sm:text-lg text-[#2B1E16] leading-tight">
                  Start an Online Game Lobby in Chat!
                </h3>
                <p className="text-[11px] font-nunito font-bold text-[#6D4C41]">
                  Pick a game below to post a live &quot;Join Game!&quot; card in chat for online members.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="coop-max-players" className="text-xs font-nunito font-black">
                  Max Players:
                </label>
                <select
                  id="coop-max-players"
                  value={launchMaxPlayers}
                  onChange={(e) => setLaunchMaxPlayers(Number(e.target.value))}
                  className="font-chewy text-xs bg-white px-2 py-1 rounded-lg comic-border cursor-pointer"
                >
                  <option value={2}>2 Players (1v1)</option>
                  <option value={8}>8 Players</option>
                  <option value={24}>24 Players (Club Max)</option>
                </select>
                <button
                  type="button"
                  onClick={() => setShowGameLauncher(false)}
                  className="p-1 rounded-full hover:bg-black/10 cursor-pointer"
                  aria-label="Close online game launcher"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'chicken_pong', title: 'Chicken Pong', icon: '🏓', mode: 'pong' as OnlineGameMode },
                { id: 'peck_duel', title: 'Peck Duel', icon: '⚡', mode: 'reaction_duel' as OnlineGameMode },
                { id: 'egg_drop_catch', title: 'Egg Drop Royale', icon: '🥚', mode: 'egg_drop' as OnlineGameMode },
                { id: 'coop_trivia_master', title: 'Flock Trivia', icon: '❓', mode: 'flock_trivia' as OnlineGameMode },
                { id: 'speed_peck_frenzy', title: 'Speed Peck Race', icon: '🌽', mode: 'speed_peck' as OnlineGameMode },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    sounds.playBawk();
                    setShowGameLauncher(false);
                    onStartOnlineGame({
                      gameId: g.id,
                      gameTitle: g.title,
                      gameIcon: g.icon,
                      mode: g.mode,
                      maxPlayers: launchMaxPlayers,
                    });
                  }}
                  className="comic-btn bg-white hover:bg-[#FFCE54] rounded-xl comic-border p-2 flex flex-col items-center text-center gap-1 cursor-pointer"
                >
                  <span className="text-xl">{g.icon}</span>
                  <span className="font-chewy text-xs text-[#2B1E16] leading-tight">{g.title}</span>
                  <span className="text-[10px] font-nunito font-bold text-[#DE3C4B]">
                    Up to {launchMaxPlayers}P
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages Stream with Polka Dot Pattern */}
        <div className="flex-1 overflow-y-auto coop-dots-pattern p-4 sm:p-6 space-y-4">
          {messages.map((msg) => {
            const isMe = msg.senderId === user.id;

            // System message (e.g. "Jesse hatched into the coop" or winner notice)
            if (msg.type === 'system') {
              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <div className="bg-[#FFFDF7] rounded-full border-2 border-dashed border-[#2B1E16] px-4 py-1.5 text-xs font-nunito font-extrabold text-[#2B1E16] comic-shadow-sm flex items-center gap-1.5">
                    <span>🐣</span>
                    <span>{msg.content}</span>
                  </div>
                </div>
              );
            }

            // Voice Chat Invite Card in Chat (Updates automatically when everyone leaves!)
            if (msg.type === 'voice_invite') {
              const isEnded = msg.voiceStatus === 'ended';
              const elapsedMs = isEnded
                ? msg.voiceDurationMs ?? 0
                : msg.voiceStartedAt
                ? Math.max(0, voiceNowMs - msg.voiceStartedAt)
                : 0;
              const durationLabel = formatVoiceDuration(elapsedMs);

              return (
                <div key={msg.id} className="flex justify-center my-3">
                  <div
                    className={`rounded-2xl comic-border comic-shadow p-3.5 sm:p-4 max-w-sm w-full flex items-center justify-between gap-3 transition-colors ${
                      isEnded ? 'bg-[#FAF4E6]' : 'bg-[#E8F8F0]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center comic-border shrink-0 ${
                          isEnded
                            ? 'bg-[#EDE3D2] text-[#7A675B]'
                            : 'bg-[#2ECC71] text-white'
                        }`}
                      >
                        {isEnded ? (
                          <PhoneOff className="w-5 h-5" />
                        ) : (
                          <Mic className="w-5 h-5 animate-pulse" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-chewy text-base text-[#2B1E16] truncate">
                          {msg.senderName}&apos;s Voice Chat
                        </div>
                        {isEnded ? (
                          <div className="text-xs font-nunito font-extrabold text-[#DE3C4B]">
                            Voice chat ended · Lasted {durationLabel}
                          </div>
                        ) : (
                          <div className="text-xs font-nunito font-bold text-[#27AE60]">
                            Voice mode active{msg.voiceStartedAt ? ` · ${durationLabel}` : ' in coop!'}
                          </div>
                        )}
                      </div>
                    </div>

                    {isEnded ? (
                      <span className="text-xs font-nunito font-black text-[#7A675B] px-2.5 py-1 bg-[#FFFDF7] rounded-lg comic-border shrink-0">
                        Ended
                      </span>
                    ) : !isInVoiceChat ? (
                      <button
                        type="button"
                        onClick={onStartVoiceChat}
                        className="comic-btn bg-[#2ECC71] hover:bg-[#27AE60] text-white px-3.5 py-1.5 rounded-xl comic-border font-chewy text-sm shrink-0 cursor-pointer"
                      >
                        Join Voice
                      </button>
                    ) : (
                      <span className="text-xs font-nunito font-extrabold text-[#27AE60] px-2 py-1 bg-white rounded-lg comic-border shrink-0">
                        Connected
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            // Live Online Multiplayer Game Lobby Card in Chat (Supports up to 24 Players!)
            if (msg.type === 'game_invite') {
              const liveRoom = msg.roomId ? rooms.find((r) => r.roomId === msg.roomId) : undefined;
              const playerCount = liveRoom ? liveRoom.players.length : 1;
              const maxPlayers = liveRoom ? liveRoom.maxPlayers : msg.maxPlayers || 24;
              const isFinished = liveRoom?.status === 'finished';

              return (
                <div key={msg.id} className="flex justify-center my-3">
                  <div className="bg-[#FFF3D6] rounded-2xl comic-border comic-shadow p-3.5 sm:p-4 max-w-md w-full flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#DE3C4B] text-white flex items-center justify-center comic-border shrink-0 text-2xl">
                        {liveRoom?.gameIcon || '🏓'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-chewy text-base text-[#2B1E16] truncate">
                          {liveRoom?.gameTitle || msg.gameTitle || 'Chicken Pong Online'}
                        </div>
                        <div className="text-xs font-nunito font-black text-[#6D4C41]">
                          Host: {msg.senderName} ·{' '}
                          <span className="text-[#DE3C4B]">
                            {liveRoom ? `${playerCount}/${maxPlayers} joined` : 'Lobby ended'}
                          </span>
                        </div>
                        {liveRoom && (
                          <div className="text-[11px] font-nunito font-bold text-[#27AE60]">
                            {liveRoom.status === 'waiting'
                              ? 'Open in Chat — Click Join!'
                              : liveRoom.status === 'playing'
                              ? 'Live Match in Progress!'
                              : liveRoom.winnerText || 'Match Finished'}
                          </div>
                        )}
                      </div>
                    </div>

                    {liveRoom && !isFinished ? (
                      <button
                        type="button"
                        onClick={() => onJoinGameRoom(liveRoom.roomId)}
                        className="comic-btn bg-[#2ECC71] hover:bg-[#27AE60] text-white px-4 py-2 rounded-xl comic-border font-chewy text-sm shrink-0 cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{liveRoom.players.some((p) => p.id === user.id) ? 'Open Match' : 'Join Game!'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onStartOnlineGame({
                            gameId: msg.gameId || 'chicken_pong',
                            gameTitle: msg.gameTitle || 'Chicken Pong',
                            gameIcon: '🏓',
                            mode: 'pong',
                            maxPlayers: 24,
                          })
                        }
                        className="comic-btn bg-[#FFCE54] hover:bg-[#FFC024] text-[#2B1E16] px-3.5 py-2 rounded-xl comic-border font-chewy text-sm shrink-0 cursor-pointer"
                      >
                        New Lobby
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // Sound burst sticker message
            if (msg.type === 'sound_burst' && msg.soundBurstStyle) {
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 my-3 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <ChickenAvatar
                      feathers={msg.senderFeathers}
                      accessory={msg.senderAccessory}
                      size="md"
                    />
                  )}

                  <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <span className="text-[11px] font-nunito font-bold text-[#8D7B68] mb-1 px-1">
                      {isMe ? 'You' : msg.senderName} · {msg.timestamp}
                    </span>

                    <SoundBurstSticker
                      burst={msg.soundBurstStyle}
                      onClick={() => {
                        if (msg.soundBurstStyle === 'BAWK!') sounds.playBawk();
                        else if (msg.soundBurstStyle === 'CLUCK') sounds.playCluck();
                        else if (msg.soundBurstStyle === 'HONK') sounds.playHonk();
                        else if (msg.soundBurstStyle === 'PECK PECK') sounds.playPeck();
                      }}
                    />

                    {renderMessageReactionsBar(msg, isMe)}
                  </div>

                  {isMe && (
                    <ChickenAvatar
                      feathers={user.feathers}
                      accessory={user.accessory}
                      size="md"
                    />
                  )}
                </div>
              );
            }

            // File or regular speech bubble message
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2.5 my-3 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {!isMe && (
                  <ChickenAvatar
                    feathers={msg.senderFeathers}
                    accessory={msg.senderAccessory}
                    size="md"
                  />
                )}

                <div className={`flex flex-col max-w-[85%] sm:max-w-md ${isMe ? 'items-end' : 'items-start'}`}>
                  <span className="text-[11px] font-nunito font-bold text-[#8D7B68] mb-1 px-1">
                    {isMe ? 'You' : msg.senderName} · {msg.timestamp}
                  </span>

                  {/* Speech bubble */}
                  <div
                    className={`rounded-2xl comic-border comic-shadow-sm p-3.5 sm:p-4 ${
                      isMe ? 'bg-[#FFCE54] text-[#2B1E16]' : 'bg-white text-[#2B1E16]'
                    }`}
                  >
                    {msg.content && (
                      <p className="font-nunito font-bold text-sm sm:text-base leading-snug whitespace-pre-wrap break-words">
                        {renderMessageContent(msg.content)}
                      </p>
                    )}

                    {/* Render Uploaded File Card if attached */}
                    {msg.file && (
                      <div className="mt-2">
                        <FileAttachmentCard
                          file={msg.file}
                          onInspectFile={(f) => setInspectingFile(f)}
                        />
                      </div>
                    )}
                  </div>

                  {renderMessageReactionsBar(msg, isMe)}
                </div>

                {isMe && (
                  <ChickenAvatar
                    feathers={user.feathers}
                    accessory={user.accessory}
                    size="md"
                  />
                )}
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>

        {/* BOTTOM SECTION: Reactions & Input */}
        <div className="bg-[#FFFDF7] border-t-[2.5px] border-[#2B1E16] p-3 sm:p-4 shrink-0">
          {/* Preset Reactions Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-2 no-scrollbar">
            {PRESET_REACTIONS.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendReaction(item)}
                className="comic-btn bg-white hover:bg-[#FFF4E0] active:bg-[#FFCE54] rounded-full comic-border comic-shadow-sm px-3.5 py-1 text-xs font-nunito font-black text-[#2B1E16] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.text}
              </button>
            ))}
          </div>

          {/* File Uploading / Error / Pending File Preview Chip */}
          {isUploadingFile && (
            <div className="mb-2 bg-[#E8F8F0] rounded-xl comic-border p-2.5 flex items-center gap-2 text-xs font-nunito font-black text-[#27AE60]">
              <span className="animate-spin">⏳</span>
              <span>Scanning &amp; uploading file to coop...</span>
            </div>
          )}

          {uploadError && (
            <div className="mb-2 bg-[#FDEDEC] rounded-xl comic-border p-2.5 flex items-center justify-between gap-2 text-xs font-nunito font-black text-[#DE3C4B]">
              <span>⚠️ {uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="p-1 rounded-full hover:bg-black/10 cursor-pointer"
                aria-label="Dismiss upload error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {pendingFile && (
            <div className="mb-2 bg-[#FFF3D6] rounded-xl comic-border p-2 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base">📎</span>
                <span className="font-nunito font-black text-xs text-[#2B1E16] truncate">
                  Ready to toss: {pendingFile.name}
                </span>
                <span className="text-[10px] font-bold text-[#7A675B]">
                  (+3 Eggs)
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  className="comic-btn px-3 py-1 rounded-lg bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border font-chewy text-xs cursor-pointer"
                >
                  Send File
                </button>
                <button
                  type="button"
                  onClick={() => setPendingFile(null)}
                  className="p-1 rounded-full hover:bg-black/10 text-[#2B1E16] cursor-pointer"
                  aria-label="Remove pending file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Main Input Row: Paperclip + Text Input + Voice button + Bawk Button */}
          <form onSubmit={handleSendMessage} className="flex items-center gap-1.5 sm:gap-2">
            {/* TAP-TO-UPLOAD File Button */}
            <button
              type="button"
              onClick={handleTriggerFileInput}
              className="comic-btn w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-[#FFF3D6] hover:bg-[#FFE8B3] comic-border comic-shadow-sm flex items-center justify-center text-[#2B1E16] shrink-0 cursor-pointer group"
              aria-label="Tap to upload files directly"
              title="Tap to upload files directly"
            >
              <Paperclip className="w-4 h-4 sm:w-5 sm:h-5 text-[#2B1E16] group-hover:rotate-45 transition-transform" />
            </button>

            {/* Voice Chat Quick Trigger */}
            <button
              type="button"
              onClick={isInVoiceChat ? onLeaveVoiceChat : onStartVoiceChat}
              className={`comic-btn w-9 h-9 sm:w-11 sm:h-11 rounded-2xl comic-border comic-shadow-sm flex items-center justify-center shrink-0 cursor-pointer ${
                isInVoiceChat
                  ? 'bg-[#2ECC71] text-white hover:bg-[#27AE60]'
                  : 'bg-[#FFF3D6] hover:bg-[#FFE8B3] text-[#2B1E16]'
              }`}
              aria-label={isInVoiceChat ? 'Disconnect voice chat' : 'Start Voice Chat'}
              title={isInVoiceChat ? 'Disconnect voice chat' : 'Start Voice Chat'}
            >
              <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Message Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Say something clucky..."
              className="flex-1 min-w-0 bg-white rounded-2xl comic-border px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base font-nunito font-bold text-[#2B1E16] placeholder:text-[#A8988B] focus:outline-none focus:ring-2 focus:ring-[#FFCE54]"
            />

            {/* Bawk! Action Send Button */}
            <button
              type="submit"
              disabled={!inputText.trim() && !pendingFile}
              className={`comic-btn px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-2xl comic-border comic-shadow-sm text-sm sm:text-lg font-chewy tracking-wider text-white shrink-0 ${
                inputText.trim() || pendingFile
                  ? 'bg-[#DE3C4B] hover:bg-[#C92A39] cursor-pointer'
                  : 'bg-[#DE3C4B]/60 opacity-70 cursor-not-allowed'
              }`}
            >
              Bawk!
            </button>
          </form>
        </div>
      </div>

      {/* Pre-Download Security & ZIP Contents Inspector Pop-Up Modal (All Files!) */}
      {inspectingFile && (
        <FileInspectModal file={inspectingFile} onClose={() => setInspectingFile(null)} />
      )}
    </div>
  );
};
