import React, { useState } from 'react';
import { ChickenProfile } from '../types';
import {
  MINIGAMES_LIST,
  filterMinigames,
  Minigame,
  getGameMaxPlayers,
} from '../utils/minigames';
import { getMinigameConfig } from '../utils/minigameEngines';
import { ChickenPong } from './games/ChickenPong';
import { EggDropCatcher } from './games/EggDropCatcher';
import { FlappyRunnerGame } from './games/FlappyRunnerGame';
import { TargetActionGame } from './games/TargetActionGame';
import { BrainBoardGame } from './games/BrainBoardGame';
import { PartySportsGame } from './games/PartySportsGame';
import { FullscreenButton } from './FullscreenButton';
import { sounds } from '../utils/audio';
import {
  Gamepad2,
  Search,
  Trophy,
  Users,
  ArrowLeft,
  Sparkles,
  Play,
  Globe,
} from 'lucide-react';

interface MinigamesArcadeProps {
  user: ChickenProfile;
  onClose: () => void;
  onStartOnlineRoom: (game: Minigame, maxPlayers: number) => void;
  onAwardEggs?: (count: number) => void;
}

export const MinigamesArcade: React.FC<MinigamesArcadeProps> = ({
  user,
  onClose,
  onStartOnlineRoom,
  onAwardEggs,
}) => {
  const [activeLocalGame, setActiveLocalGame] = useState<Minigame | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMaxPlayers, setSelectedMaxPlayers] = useState<number>(24);

  const categories = [
    { id: 'all', label: 'All 100+ Games', icon: '🌟' },
    { id: 'multiplayer', label: 'Online 2–24P', icon: '👥' },
    { id: 'arcade', label: 'Arcade Classics', icon: '🕹️' },
    { id: 'action', label: 'Action & Skill', icon: '⚡' },
    { id: 'puzzle', label: 'Puzzle & Brain', icon: '🧩' },
    { id: 'party', label: 'Party & Casual', icon: '🎉' },
    { id: 'sports', label: 'Barn Sports', icon: '⚽' },
  ];

  const filteredGames = filterMinigames(MINIGAMES_LIST, searchQuery, selectedCategory);

  const handleStartOnline = (game: Minigame) => {
    sounds.playBawk();
    const cap = Math.min(24, Math.max(2, selectedMaxPlayers || getGameMaxPlayers(game)));
    onStartOnlineRoom(game, cap);
  };

  const handlePlayLocal = (game: Minigame) => {
    sounds.playPop();
    setActiveLocalGame(game);
  };

  if (activeLocalGame) {
    const cfg = getMinigameConfig(activeLocalGame.id);
    if (cfg.family === 'pong') {
      const courtBgMap: Record<string, string> = {
        coop_air_hockey: '#EAF8FF',
        egg_volley: '#FFF6DC',
        feather_badminton: '#E8F8F0',
      };
      return (
        <ChickenPong
          user={user}
          onClose={() => setActiveLocalGame(null)}
          onPostChallenge={() => handleStartOnline(activeLocalGame)}
          onAwardEggs={onAwardEggs}
          gameTitle={activeLocalGame.title}
          gameIcon={activeLocalGame.icon}
          ballIcon={cfg.targetIcon}
          courtBg={courtBgMap[activeLocalGame.id] || '#FFFDF7'}
        />
      );
    }
    if (cfg.family === 'catcher') {
      return (
        <EggDropCatcher
          user={user}
          onClose={() => setActiveLocalGame(null)}
          onAwardEggs={onAwardEggs}
          gameTitle={activeLocalGame.title}
          gameIcon={activeLocalGame.icon}
          heroIcon={cfg.heroIcon}
          targetIcon={cfg.targetIcon}
          hazardIcon={cfg.hazardIcon}
          driftWind={cfg.driftWind}
          nightMode={cfg.nightMode}
          winGoal={cfg.winGoal}
          instructions={cfg.instructions}
        />
      );
    }
    if (cfg.family === 'flappy' || cfg.family === 'runner' || cfg.family === 'lane_dodge') {
      return (
        <FlappyRunnerGame
          game={activeLocalGame}
          config={cfg}
          user={user}
          onClose={() => setActiveLocalGame(null)}
          onAwardEggs={onAwardEggs}
        />
      );
    }
    if (cfg.family === 'shooter' || cfg.family === 'whack' || cfg.family === 'slice') {
      return (
        <TargetActionGame
          game={activeLocalGame}
          config={cfg}
          user={user}
          onClose={() => setActiveLocalGame(null)}
          onAwardEggs={onAwardEggs}
        />
      );
    }
    if (
      cfg.family === 'memory' ||
      cfg.family === 'simon' ||
      cfg.family === 'word_scramble' ||
      cfg.family === 'math_blitz' ||
      cfg.family === 'slider' ||
      cfg.family === 'shell_shuffle' ||
      cfg.family === 'hidden_search' ||
      cfg.family === 'sort_match' ||
      cfg.family === 'tic_tac_toe' ||
      cfg.family === 'connect_four' ||
      cfg.family === 'snake' ||
      cfg.family === 'breakout' ||
      cfg.family === 'grid_battle' ||
      cfg.family === 'pipe_rotate' ||
      cfg.family === 'maze'
    ) {
      return (
        <BrainBoardGame
          game={activeLocalGame}
          config={cfg}
          user={user}
          onClose={() => setActiveLocalGame(null)}
          onAwardEggs={onAwardEggs}
        />
      );
    }
    return (
      <PartySportsGame
        game={activeLocalGame}
        config={cfg}
        user={user}
        onClose={() => setActiveLocalGame(null)}
        onAwardEggs={onAwardEggs}
      />
    );
  }

  return (
    <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] overflow-hidden">
      {/* Top Header Bar */}
      <header className="px-4 sm:px-8 py-3.5 bg-[#FFCE54] border-b-[2.5px] border-[#2B1E16] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#2B1E16] comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Coop
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-6 h-6 text-[#DE3C4B]" />
              <h1 className="font-chewy text-2xl sm:text-3xl text-[#2B1E16] leading-none">
                Bawk Arcade ({MINIGAMES_LIST.length} Minigames)
              </h1>
            </div>
            <p className="text-xs font-nunito font-black text-[#6D4C41] mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#DE3C4B]" />
              <span>Made by Jesse Belk</span>
              <span>·</span>
              <span className="text-[#DE3C4B]">Start any game in Coop Chat for up to 24 players online!</span>
            </p>
          </div>
        </div>

        {/* Max Players Selector + Total Games */}
        <div className="flex items-center gap-2.5">
          <div className="bg-white px-3 py-1 rounded-xl comic-border comic-shadow-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-[#DE3C4B]" />
            <label htmlFor="max-players-select" className="text-xs font-nunito font-black">
              Room Size:
            </label>
            <select
              id="max-players-select"
              value={selectedMaxPlayers}
              onChange={(e) => setSelectedMaxPlayers(Number(e.target.value))}
              className="font-chewy text-sm bg-[#FFF3D6] px-2 py-0.5 rounded-lg border border-[#2B1E16] cursor-pointer"
            >
              <option value={2}>2 Players</option>
              <option value={4}>4 Players</option>
              <option value={8}>8 Players</option>
              <option value={16}>16 Players</option>
              <option value={24}>24 Players (Max)</option>
            </select>
          </div>

          <FullscreenButton />

          <div className="hidden sm:flex bg-white px-3.5 py-1.5 rounded-xl comic-border comic-shadow-sm items-center gap-2">
            <Trophy className="w-4 h-4 text-[#FFCE54]" />
            <span className="font-chewy text-sm text-[#2B1E16]">
              {MINIGAMES_LIST.length} Games
            </span>
          </div>
        </div>
      </header>

      {/* Featured Banner: Online Chicken Pong 2P / 24P */}
      <div className="mx-4 sm:mx-8 mt-4 p-4 sm:p-5 rounded-3xl bg-[#DE3C4B] text-white comic-border-thick comic-shadow shrink-0 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFCE54] comic-border flex items-center justify-center text-3xl shrink-0">
            🏓
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#FFCE54] text-[#2B1E16] text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider comic-border">
                ONLINE MULTIPLAYER
              </span>
              <span className="bg-white text-[#2B1E16] text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 comic-border">
                <Users className="w-3 h-3 text-[#DE3C4B]" /> 2 to 24 Players Online
              </span>
            </div>
            <h2 className="font-chewy text-2xl sm:text-3xl mt-1">Chicken Pong 2P / 24P</h2>
            <p className="text-xs sm:text-sm font-nunito font-bold text-white/95 max-w-xl">
              Start an online lobby directly in Coop Chat so club members can click Join Game and play live together!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => handleStartOnline(MINIGAMES_LIST[0])}
            className="comic-btn flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border font-chewy text-lg cursor-pointer"
          >
            <Globe className="w-5 h-5" /> Start Online in Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveLocalGame(MINIGAMES_LIST[0])}
            className="comic-btn flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-[#FFCE54] hover:bg-[#FFC024] text-[#2B1E16] comic-border font-chewy text-base cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-current" /> Solo Practice
          </button>
        </div>
      </div>

      {/* Search & Category Filter Navigation */}
      <div className="px-4 sm:px-8 pt-4 pb-2 shrink-0">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  sounds.playPop();
                }}
                className={`comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl comic-border text-xs font-nunito font-black whitespace-nowrap cursor-pointer transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-[#2B1E16] text-[#FFCE54] comic-shadow-sm'
                    : 'bg-white hover:bg-[#FFF4E0] text-[#2B1E16]'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A675B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 100+ minigames..."
              className="w-full pl-9 pr-3.5 py-2 bg-white rounded-xl comic-border text-xs sm:text-sm font-nunito font-bold text-[#2B1E16] placeholder:text-[#A8988B] focus:outline-none focus:ring-2 focus:ring-[#FFCE54]"
            />
          </div>
        </div>
      </div>

      {/* Grid of 100+ Minigames */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-3 pb-8">
        <div className="flex items-center justify-between mb-3 text-xs font-nunito font-black text-[#7A675B]">
          <span>
            Showing {filteredGames.length} of {MINIGAMES_LIST.length} minigames
          </span>
          <span className="text-[#DE3C4B]">Made by Jesse Belk</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredGames.map((game) => {
            return (
              <div
                key={game.id}
                className="rounded-2xl comic-border comic-shadow-sm p-4 flex flex-col justify-between bg-white transition-transform hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="w-12 h-12 rounded-xl bg-[#FFF3D6] comic-border flex items-center justify-center text-2xl shrink-0">
                      {game.icon}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-nunito font-black px-2 py-0.5 rounded-full bg-[#FFF3D6] text-[#6D4C41] comic-border">
                        Up to {selectedMaxPlayers}P Online
                      </span>
                      <span className="text-[10px] font-nunito font-bold text-[#7A675B] flex items-center gap-0.5">
                        <span>🥚</span> +{game.eggReward}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-chewy text-lg text-[#2B1E16] leading-snug">{game.title}</h3>
                  <p className="text-xs font-nunito font-bold text-[#6D4C41] mt-1 line-clamp-2 leading-relaxed">
                    {game.description}
                  </p>
                </div>

                <div className="mt-3.5 pt-3 border-t border-[#2B1E16]/10 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStartOnline(game)}
                    className="comic-btn flex-1 py-1.5 px-3 rounded-xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border text-xs font-chewy flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Start Online</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlayLocal(game)}
                    className="comic-btn py-1.5 px-2.5 rounded-xl bg-[#FFCE54] hover:bg-[#FFC024] comic-border text-[#2B1E16] text-xs font-chewy cursor-pointer"
                    title="Play local practice"
                  >
                    Solo
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="py-2.5 px-4 bg-[#FFFDF7] border-t-[2.5px] border-[#2B1E16] text-center text-xs font-nunito font-extrabold text-[#7A675B] shrink-0">
        Bawk Club Minigames Arcade · Over 100+ online games (up to 24 players) ·{' '}
        <span className="text-[#DE3C4B] font-black">Made by Jesse Belk</span>
      </footer>
    </div>
  );
};
