import React from 'react';
import { ChickenProfile, OnlineGameRoom } from '../../types';
import { ChickenAvatar } from '../ChickenAvatar';
import { FullscreenButton } from '../FullscreenButton';
import { ChickenPong } from './ChickenPong';
import { EggDropCatcher } from './EggDropCatcher';
import { coopSocket } from '../../utils/coopSocket';
import { sounds } from '../../utils/audio';
import { ArrowLeft, Play, RotateCcw, Trophy, Users, Zap, Clock } from 'lucide-react';

interface OnlineGameArenaProps {
  room: OnlineGameRoom;
  user: ChickenProfile;
  onClose: () => void;
}

export const OnlineGameArena: React.FC<OnlineGameArenaProps> = ({ room, user, onClose }) => {
  const isHost = room.hostId === user.id;
  const isJoined = room.players.some((p) => p.id === user.id);

  const handleJoin = () => {
    sounds.playPop();
    coopSocket.joinGameRoom(room.roomId, user);
  };

  const handleStart = () => {
    sounds.playBawk();
    coopSocket.startGameRoom(room.roomId);
  };

  const handleLeave = () => {
    sounds.playPeck();
    onClose();
  };

  // Waiting Lobby (Supports up to 24 Chickens!)
  if (room.status === 'waiting') {
    return (
      <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 overflow-hidden select-none">
        {/* Top Bar */}
        <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16] shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleLeave}
              className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#FFF3D6] comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Coop
            </button>
            <div>
              <h2 className="font-chewy text-2xl text-[#2B1E16] leading-none flex items-center gap-2">
                <span>{room.gameIcon} {room.gameTitle}</span>
                <span className="text-xs font-nunito font-black bg-[#2ECC71] text-white px-2.5 py-0.5 rounded-full comic-border">
                  ONLINE LOBBY
                </span>
              </h2>
              <p className="text-xs font-nunito font-bold text-[#7A675B] mt-0.5">
                Hosted by {room.hostName} · Up to {room.maxPlayers} players can join from chat!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <FullscreenButton />
            <div className="bg-[#FFCE54] px-4 py-1.5 rounded-xl comic-border comic-shadow-sm flex items-center gap-2 font-chewy text-base">
              <Users className="w-4 h-4 text-[#DE3C4B]" />
              <span>
                {room.players.length} / {room.maxPlayers} Chickens
              </span>
            </div>
          </div>
        </div>

        {/* Lobby Center Card */}
        <div className="flex-1 flex flex-col items-center justify-center py-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-[#2B1E16]/10">
              <div>
                <h3 className="font-chewy text-2xl text-[#2B1E16]">
                  Flock Lobby ({room.players.length}/{room.maxPlayers})
                </h3>
                <p className="text-xs font-nunito font-bold text-[#7A675B]">
                  Bawk Club members in chat can click &quot;Join Game!&quot; to hop into this match.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {!isJoined && (
                  <button
                    type="button"
                    onClick={handleJoin}
                    className="comic-btn px-5 py-2.5 rounded-2xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border comic-shadow font-chewy text-lg cursor-pointer"
                  >
                    Join Match!
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStart}
                  className="comic-btn flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border comic-shadow font-chewy text-lg cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>{isHost ? 'Start Online Game!' : 'Start Now!'}</span>
                </button>
              </div>
            </div>

            {/* 24-Slot Chicken Roster */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 mt-5">
              {room.players.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-2xl comic-border p-2.5 flex flex-col items-center text-center gap-1 ${
                    p.id === user.id ? 'bg-[#FFCE54] comic-shadow-sm' : 'bg-[#FFF9EE]'
                  }`}
                >
                  <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="md" />
                  <span className="font-chewy text-sm text-[#2B1E16] truncate w-full">
                    {p.name}
                  </span>
                  <span className="text-[10px] font-nunito font-black text-[#DE3C4B] uppercase">
                    {p.id === room.hostId ? '👑 Host' : room.mode === 'pong' ? `${p.team} team` : 'Ready'}
                  </span>
                </div>
              ))}

              {/* Empty open seats indicator up to maxPlayers (show compact preview slots) */}
              {Array.from({ length: Math.max(0, Math.min(24, room.maxPlayers) - room.players.length) })
                .slice(0, Math.max(0, 12 - room.players.length))
                .map((_, idx) => (
                  <div
                    key={`open_${idx}`}
                    className="rounded-2xl border-2 border-dashed border-[#D4C5A9] p-2.5 flex flex-col items-center justify-center text-center min-h-[96px] opacity-70"
                  >
                    <span className="text-lg">🥚</span>
                    <span className="text-[10px] font-nunito font-bold text-[#8D7B68]">Open Spot</span>
                  </div>
                ))}
            </div>

            {room.maxPlayers > 12 && (
              <p className="text-center text-xs font-nunito font-bold text-[#8D7B68] mt-3">
                Room supports up to {room.maxPlayers} online Bawk Club players simultaneously!
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Finished Podium Screen
  if (room.status === 'finished') {
    const sorted = [...room.players].sort((a, b) => b.score - a.score);

    return (
      <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 overflow-y-auto select-none">
        <div className="max-w-2xl w-full mx-auto my-auto bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-6 sm:p-8 text-center">
          <Trophy className="w-16 h-16 text-[#FFCE54] mx-auto mb-2 animate-bounce" />
          <h2 className="font-chewy text-3xl sm:text-4xl text-[#2B1E16]">Match Complete!</h2>
          <p className="font-nunito font-black text-base text-[#DE3C4B] mt-1 mb-5">
            {room.winnerText || 'Eggcellent Match!'}
          </p>

          {/* Top Players Podium */}
          <div className="space-y-2 mb-6 max-h-72 overflow-y-auto pr-1 text-left">
            {sorted.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-4 py-2.5 rounded-2xl comic-border ${
                  idx === 0 ? 'bg-[#FFCE54] comic-shadow-sm' : 'bg-[#FFF9EE]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-chewy text-lg w-6">#{idx + 1}</span>
                  <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="sm" />
                  <span className="font-chewy text-base text-[#2B1E16] truncate">{p.name}</span>
                </div>
                <span className="font-chewy text-lg text-[#DE3C4B]">{p.score} pts</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleStart}
              className="comic-btn flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border comic-shadow font-chewy text-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Play Rematch
            </button>
            <button
              type="button"
              onClick={handleLeave}
              className="comic-btn flex items-center gap-2 px-6 py-3 rounded-2xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow font-chewy text-lg cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Coop Chat
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Playing: Mode 1 — Online Chicken Pong (2P or 24P Team Pong)
  if (room.mode === 'pong') {
    return <ChickenPong user={user} onClose={handleLeave} onlineRoom={room} />;
  }

  // Playing: Mode 2 — Online Egg Drop Royale (up to 24 players)
  if (room.mode === 'egg_drop') {
    const leaderboard = [...room.players].sort((a, b) => b.score - a.score);
    return (
      <EggDropCatcher
        user={user}
        onClose={handleLeave}
        onlineTimeRemaining={room.roundState?.timeRemainingSec ?? 25}
        onlineLeaderboard={leaderboard}
        onScoreUpdate={(delta) => coopSocket.sendGameAction(room.roomId, user.id, { points: delta })}
      />
    );
  }

  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);

  // Playing: Mode 3 — Online 24-Player Peck Reaction Duel
  if (room.mode === 'reaction_duel') {
    const wormVisible = Boolean(room.roundState?.wormVisible);
    return (
      <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 select-none overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
          <button
            type="button"
            onClick={handleLeave}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white comic-border font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Leave Match
          </button>
          <div className="font-chewy text-xl sm:text-2xl">
            ⚡ {room.gameTitle} · Round {room.roundState?.round}/{room.roundState?.maxRounds}
          </div>
          <div className="flex items-center gap-2">
            <FullscreenButton />
            <div className="bg-[#FFCE54] px-3 py-1 rounded-xl comic-border font-chewy text-sm">
              {room.players.length}/{room.maxPlayers} Online
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row gap-4 my-4 overflow-hidden">
          <div className="flex-1 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg flex flex-col items-center justify-center p-6 text-center">
            {room.roundState?.roundWinnerName && !wormVisible && (
              <div className="mb-3 px-4 py-1.5 bg-[#FFCE54] rounded-full comic-border font-chewy text-base animate-bounce">
                🪱 {room.roundState.roundWinnerName} snatched the worm!
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (wormVisible) {
                  sounds.playEggPop();
                  coopSocket.sendGameAction(room.roomId, user.id);
                } else {
                  sounds.playPeck();
                }
              }}
              className={`comic-btn w-56 h-56 sm:w-64 sm:h-64 rounded-full comic-border-thick comic-shadow-lg flex flex-col items-center justify-center transition-all cursor-pointer ${
                wormVisible
                  ? 'bg-[#2ECC71] hover:bg-[#27AE60] text-white scale-105'
                  : 'bg-[#FFF3D6] text-[#7A675B]'
              }`}
            >
              <span className="text-6xl sm:text-7xl mb-2">{wormVisible ? '🪱' : '🌾'}</span>
              <span className="font-chewy text-2xl sm:text-3xl">
                {wormVisible ? 'PECK NOW!' : 'Wait for worm...'}
              </span>
            </button>
          </div>

          <div className="w-full lg:w-72 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow p-4 overflow-y-auto">
            <h3 className="font-chewy text-lg mb-2">Flock Scores ({room.players.length})</h3>
            <div className="space-y-2">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-2 rounded-xl comic-border ${
                    p.id === user.id ? 'bg-[#FFCE54]' : 'bg-[#FFF9EE]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-chewy text-sm">#{idx + 1}</span>
                    <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="xs" />
                    <span className="font-nunito font-black text-xs truncate">{p.name}</span>
                  </div>
                  <span className="font-chewy text-base text-[#DE3C4B]">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Playing: Mode 4 — Online 24-Player Flock Trivia / Word Scramble / Math Blitz
  if (
    room.mode === 'flock_trivia' ||
    room.mode === 'word_scramble' ||
    room.mode === 'math_blitz'
  ) {
    const qText = room.roundState?.questionText || 'Loading online round...';
    const options = room.roundState?.options || [];
    const hint = room.roundState?.promptHint;
    return (
      <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 select-none overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
          <button
            type="button"
            onClick={handleLeave}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white comic-border font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Leave
          </button>
          <div className="font-chewy text-xl sm:text-2xl">
            {room.gameIcon} {room.gameTitle} · Round {room.roundState?.round}/{room.roundState?.maxRounds}
          </div>
          <div className="flex items-center gap-2">
            <FullscreenButton />
            <div className="bg-[#FFCE54] px-3.5 py-1 rounded-xl comic-border font-chewy text-base flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#DE3C4B]" />
              <span>{room.roundState?.timeRemainingSec ?? 12}s</span>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row gap-4 my-4 overflow-hidden">
          <div className="flex-1 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-6 flex flex-col justify-center">
            <span className="text-xs font-nunito font-black uppercase text-[#DE3C4B] mb-1">
              {room.mode === 'word_scramble'
                ? 'Word Scramble Challenge'
                : room.mode === 'math_blitz'
                ? 'Speed Math Blitz'
                : 'Coop Trivia Challenge'}{' '}
              · {room.roundState?.round}/{room.roundState?.maxRounds}
            </span>
            {hint && (
              <p className="text-xs font-nunito font-bold text-[#7A675B] mb-2">{hint}</p>
            )}
            <h3 className="font-chewy text-2xl sm:text-3xl text-[#2B1E16] mb-6">{qText}</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {options.map((opt, idx) => (
                <button
                  key={`${room.roundState?.round}_${idx}`}
                  type="button"
                  onClick={() => {
                    sounds.playPop();
                    coopSocket.sendGameAction(room.roomId, user.id, { answerIndex: idx });
                  }}
                  className="comic-btn p-4 rounded-2xl bg-[#FFF3D6] hover:bg-[#FFCE54] comic-border comic-shadow-sm text-left font-nunito font-black text-base cursor-pointer"
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full lg:w-72 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow p-4 overflow-y-auto">
            <h3 className="font-chewy text-lg mb-2">Live Standings ({room.players.length})</h3>
            <div className="space-y-2">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-2 rounded-xl comic-border ${
                    p.id === user.id ? 'bg-[#FFCE54]' : 'bg-[#FFF9EE]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-chewy text-sm">#{idx + 1}</span>
                    <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="xs" />
                    <span className="font-nunito font-black text-xs truncate">{p.name}</span>
                  </div>
                  <span className="font-chewy text-base text-[#DE3C4B]">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Playing: Mode 5 — Online 24-Player Red-Light Green-Light
  if (room.mode === 'red_light') {
    const isGreen = (room.roundState?.lightColor || 'green') === 'green';
    const maxScore = Math.max(25, ...(room.players.map((p) => p.score) || [0]));
    return (
      <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 select-none overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
          <button
            type="button"
            onClick={handleLeave}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white comic-border font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Leave
          </button>
          <div className="font-chewy text-xl sm:text-2xl">
            {room.gameIcon} {room.gameTitle}
          </div>
          <div className="flex items-center gap-2">
            <FullscreenButton />
            <div className="bg-[#FFCE54] px-3.5 py-1 rounded-xl comic-border font-chewy text-base flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#DE3C4B]" />
              <span>{room.roundState?.timeRemainingSec ?? 25}s</span>
            </div>
          </div>
        </div>

        <div className="my-3">
          <div
            className={`py-3 px-5 rounded-2xl comic-border text-center font-chewy text-2xl text-white ${
              isGreen ? 'bg-[#2ECC71]' : 'bg-[#DE3C4B] animate-pulse'
            }`}
          >
            {isGreen ? '🟢 GREEN LIGHT! RUN FORWARD!' : '🔴 RED LIGHT! FREEZE RIGHT THERE!'}
          </div>
        </div>

        <div className="flex-1 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-4 overflow-y-auto space-y-2.5">
          {sortedPlayers.map((p) => {
            const pct = Math.min(100, Math.round((p.score / maxScore) * 100));
            return (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-nunito font-black">
                  <span>{p.name}</span>
                  <span className="text-[#DE3C4B]">{p.score} steps</span>
                </div>
                <div className="h-7 bg-[#FFF3D6] rounded-full comic-border relative overflow-hidden flex items-center px-1">
                  <div
                    className={`h-5 rounded-full transition-all duration-100 ${
                      p.id === user.id ? 'bg-[#DE3C4B]' : 'bg-[#FFCE54]'
                    }`}
                    style={{ width: `${Math.max(8, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={() => {
              if (isGreen) sounds.playPeck();
              else sounds.playHonk();
              coopSocket.sendGameAction(room.roomId, user.id, { points: isGreen ? 1 : -3 });
            }}
            className="comic-btn px-10 py-4 rounded-2xl bg-[#2B1E16] text-[#FFCE54] comic-border-thick comic-shadow-lg font-chewy text-2xl cursor-pointer"
          >
            {isGreen ? '🏃 STEP FORWARD!' : '⚠️ RISK IT (RED!)'}
          </button>
        </div>
      </div>
    );
  }

  // Playing: Mode 6 — Online 24-Player Target Shootout (Pop targets on grid)
  if (room.mode === 'target_shoot') {
    const activeSlot = ((room.roundState?.timeRemainingSec ?? 25) * 7 + (room.players[0]?.score ?? 0)) % 9;
    return (
      <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 select-none overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
          <button
            type="button"
            onClick={handleLeave}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white comic-border font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Leave
          </button>
          <div className="font-chewy text-xl sm:text-2xl">
            {room.gameIcon} {room.gameTitle}
          </div>
          <div className="flex items-center gap-2">
            <FullscreenButton />
            <div className="bg-[#FFCE54] px-3.5 py-1 rounded-xl comic-border font-chewy text-base flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#DE3C4B]" />
              <span>{room.roundState?.timeRemainingSec ?? 25}s</span>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row gap-4 my-4 overflow-hidden">
          <div className="flex-1 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-6 grid grid-cols-3 gap-4 place-items-center">
            {Array.from({ length: 9 }, (_, idx) => {
              const isTarget = idx === activeSlot || idx === (activeSlot + 4) % 9;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (isTarget) {
                      sounds.playEggPop();
                      coopSocket.sendGameAction(room.roomId, user.id, { points: 2 });
                    } else {
                      sounds.playPeck();
                    }
                  }}
                  className={`comic-btn w-full h-24 rounded-2xl comic-border text-4xl cursor-pointer ${
                    isTarget ? 'bg-[#FFCE54] scale-105' : 'bg-[#FFF3D6]/60'
                  }`}
                >
                  {isTarget ? room.gameIcon : '🕳️'}
                </button>
              );
            })}
          </div>

          <div className="w-full lg:w-72 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow p-4 overflow-y-auto">
            <h3 className="font-chewy text-lg mb-2">Sharpshooters ({room.players.length})</h3>
            <div className="space-y-2">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-2 rounded-xl comic-border ${
                    p.id === user.id ? 'bg-[#FFCE54]' : 'bg-[#FFF9EE]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-chewy text-sm">#{idx + 1}</span>
                    <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="xs" />
                    <span className="font-nunito font-black text-xs truncate">{p.name}</span>
                  </div>
                  <span className="font-chewy text-base text-[#DE3C4B]">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Playing: Mode 7 — Default 24-Player Speed Peck / Action Race
  const maxRaceScore = Math.max(40, ...(room.players.map((p) => p.score) || [0]));
  return (
    <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-4 sm:p-6 select-none overflow-hidden">
      <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
        <button
          type="button"
          onClick={handleLeave}
          className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white comic-border font-chewy text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Leave Match
        </button>
        <div className="font-chewy text-xl sm:text-2xl">
          {room.gameIcon} {room.gameTitle}
        </div>
        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="bg-[#FFCE54] px-3.5 py-1 rounded-xl comic-border font-chewy text-base flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#DE3C4B]" />
            <span>{room.roundState?.timeRemainingSec ?? 25}s</span>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-4 sm:p-6 my-3 overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-chewy text-lg text-[#2B1E16]">
            24-Player Barnyard Race ({room.players.length}/{room.maxPlayers} online)
          </h3>
          <span className="text-xs font-nunito font-bold text-[#7A675B]">
            Tap fast to race your chicken!
          </span>
        </div>

        <div className="space-y-2.5">
          {sortedPlayers.map((p) => {
            const pct = Math.min(100, Math.round((p.score / maxRaceScore) * 100));
            return (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-nunito font-black">
                  <span>{p.name}</span>
                  <span className="text-[#DE3C4B]">{p.score} pts</span>
                </div>
                <div className="h-7 bg-[#FFF3D6] rounded-full comic-border relative overflow-hidden flex items-center px-1">
                  <div
                    className={`h-5 rounded-full transition-all duration-100 ${
                      p.id === user.id ? 'bg-[#DE3C4B]' : 'bg-[#FFCE54]'
                    }`}
                    style={{ width: `${Math.max(8, pct)}%` }}
                  />
                  <div className="ml-1">
                    <ChickenAvatar feathers={p.feathers} accessory={p.accessory} size="xs" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => {
            sounds.playPeck();
            coopSocket.sendGameAction(room.roomId, user.id, { points: 1 });
          }}
          className="comic-btn px-10 py-4 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border-thick comic-shadow-lg font-chewy text-2xl flex items-center gap-2 cursor-pointer"
        >
          <Zap className="w-6 h-6 fill-current" />
          <span>PECK! (+1)</span>
        </button>
      </div>
    </div>
  );
};
