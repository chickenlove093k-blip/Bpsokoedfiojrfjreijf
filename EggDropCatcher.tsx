import React, { useState, useEffect, useRef } from 'react';
import { ChickenProfile } from '../../types';
import { ChickenAvatar } from '../ChickenAvatar';
import { FullscreenButton } from '../FullscreenButton';
import { sounds } from '../../utils/audio';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';

interface EggDropCatcherProps {
  user: ChickenProfile;
  onClose: () => void;
  onAwardEggs?: (count: number) => void;
  onScoreUpdate?: (delta: number) => void;
  onlineTimeRemaining?: number;
  onlineLeaderboard?: { id: string; name: string; score: number }[];
  gameTitle?: string;
  gameIcon?: string;
  heroIcon?: string;
  targetIcon?: string;
  hazardIcon?: string;
  driftWind?: boolean;
  nightMode?: boolean;
  winGoal?: number;
  instructions?: string;
}

interface FallingEgg {
  id: number;
  x: number;
  y: number;
  speed: number;
  drift: number;
  type: 'normal' | 'gold' | 'rotten';
}

export const EggDropCatcher: React.FC<EggDropCatcherProps> = ({
  user,
  onClose,
  onAwardEggs,
  onScoreUpdate,
  onlineTimeRemaining,
  onlineLeaderboard,
  gameTitle = 'Egg Drop Catcher',
  gameIcon = '🥚',
  heroIcon = '🧺',
  targetIcon = '🥚',
  hazardIcon = '🪨',
  driftWind = false,
  nightMode = false,
  winGoal = 15,
  instructions = 'Slide left and right (A/D, arrows, or mouse) to catch targets. Avoid hazards!',
}) => {
  const isOnline = typeof onlineTimeRemaining === 'number';
  const [basketX, setBasketX] = useState<number>(50);
  const [score, setScore] = useState<number>(0);
  const [eggs, setEggs] = useState<FallingEgg[]>([]);
  const [isPlaying, setIsPlaying] = useState<boolean>(isOnline);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [splatEffect, setSplatEffect] = useState<{ x: number; y: number } | null>(null);

  const basketXRef = useRef(basketX);
  basketXRef.current = basketX;
  const eggIdCounter = useRef(0);

  const startGame = () => {
    setScore(0);
    setEggs([]);
    setBasketX(50);
    setIsGameOver(false);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (isOnline) {
      setIsPlaying(true);
    }
  }, [isOnline]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setBasketX((prev) => Math.max(8, prev - 7));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setBasketX((prev) => Math.min(92, prev + 7));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    const interval = setInterval(() => {
      setEggs((prev) => {
        const next: FallingEgg[] = [];

        if (Math.random() < 0.3 && prev.length < 6) {
          eggIdCounter.current += 1;
          const rand = Math.random();
          const eggType = rand < 0.22 ? 'gold' : rand < 0.36 ? 'rotten' : 'normal';
          next.push({
            id: eggIdCounter.current,
            x: Math.floor(Math.random() * 80) + 10,
            y: 0,
            speed: 2.5 + Math.random() * 2.1,
            drift: driftWind ? (Math.random() - 0.5) * 1.9 : 0,
            type: eggType,
          });
        }

        for (const egg of prev) {
          const nextY = egg.y + egg.speed;
          const nextX = Math.max(6, Math.min(94, egg.x + egg.drift));
          if (nextY >= 80 && nextY <= 90 && Math.abs(nextX - basketXRef.current) < 11) {
            let delta = 1;
            if (egg.type === 'gold') {
              sounds.playEggPop();
              delta = 3;
            } else if (egg.type === 'normal') {
              sounds.playPop();
              delta = 1;
            } else {
              sounds.playHonk();
              delta = -2;
            }
            setScore((s) => Math.max(0, s + delta));
            onScoreUpdate?.(delta);
          } else if (nextY >= 95) {
            if (egg.type !== 'rotten') {
              setSplatEffect({ x: nextX, y: 92 });
              setTimeout(() => setSplatEffect(null), 450);
            }
          } else {
            next.push({ ...egg, x: nextX, y: nextY });
          }
        }

        return next;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [isPlaying, isGameOver, onScoreUpdate, driftWind]);

  useEffect(() => {
    if (!isOnline && score >= winGoal && !isGameOver) {
      setIsGameOver(true);
      sounds.playBawk();
      onAwardEggs?.(12);
    }
  }, [isOnline, score, isGameOver, onAwardEggs, winGoal]);

  return (
    <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-3 sm:p-5 select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h2 className="font-chewy text-xl sm:text-2xl text-[#2B1E16] leading-tight">
              {gameIcon} {gameTitle}
            </h2>
            <p className="text-[11px] font-nunito font-bold text-[#7A675B]">
              {isOnline ? `Online Match · ${onlineTimeRemaining}s left` : `Reach ${winGoal} pts to win · Made by Jesse Belk`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="bg-[#FFCE54] px-4 py-1.5 rounded-xl comic-border comic-shadow-sm text-[#2B1E16] flex items-center gap-2">
            <span className="text-xs font-nunito font-black">Score:</span>
            <span className="font-chewy text-2xl tabular-nums">
              {isOnline ? score : `${score} / ${winGoal}`}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-3 my-3 overflow-hidden">
        {/* Play Area */}
        <div
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = ((e.clientX - rect.left) / rect.width) * 100;
            setBasketX(Math.max(8, Math.min(92, pct)));
          }}
          className={`flex-1 relative rounded-3xl comic-border-thick comic-shadow-lg overflow-hidden touch-none ${
            nightMode ? 'bg-[#121829] text-white' : 'bg-[#FFFDF7]'
          }`}
        >
          <div className={`absolute top-2 left-4 text-xs font-chewy ${nightMode ? 'text-[#FFCE54]' : 'text-[#8D7B68]/70'}`}>
            {gameTitle} Arena {driftWind ? '· 🌬️ Wind Gusts' : ''}
          </div>

          {eggs.map((egg) => (
            <div
              key={egg.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-2xl"
              style={{ left: `${egg.x}%`, top: `${egg.y}%` }}
            >
              {egg.type === 'gold' ? '🌟' : egg.type === 'rotten' ? hazardIcon : targetIcon}
            </div>
          ))}

          {splatEffect && (
            <div
              className="absolute text-xl -translate-x-1/2 -translate-y-1/2 animate-ping"
              style={{ left: `${splatEffect.x}%`, top: `${splatEffect.y}%` }}
            >
              💥
            </div>
          )}

          <div
            className="absolute bottom-3 -translate-x-1/2 flex flex-col items-center transition-all duration-75 pointer-events-none"
            style={{ left: `${basketX}%` }}
          >
            <div className="text-3xl filter drop-shadow">{heroIcon}</div>
            <div className="-mt-3">
              <ChickenAvatar feathers={user.feathers} accessory={user.accessory} size="sm" />
            </div>
          </div>

          {isGameOver && !isOnline && (
            <div className="absolute inset-0 bg-[#FDF8EB]/92 flex flex-col items-center justify-center p-6 text-center text-[#2B1E16]">
              <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
                <Trophy className="w-12 h-12 text-[#FFCE54] mx-auto mb-2" />
                <h3 className="font-chewy text-3xl text-[#2B1E16]">Winner! You Did It!</h3>
                <p className="font-nunito font-bold text-xs text-[#7A675B] mt-1 mb-4">
                  You scored {score} points in {gameTitle} and earned +12 golden eggs!
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="comic-btn flex items-center gap-2 mx-auto px-6 py-2.5 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-base cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Play Again
                </button>
              </div>
            </div>
          )}

          {!isPlaying && !isGameOver && (
            <div className="absolute inset-0 bg-[#FDF8EB]/90 flex flex-col items-center justify-center p-6 text-center text-[#2B1E16]">
              <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
                <div className="text-4xl mb-1">{gameIcon}</div>
                <h3 className="font-chewy text-3xl text-[#2B1E16] mb-2">{gameTitle}</h3>
                <p className="font-nunito font-bold text-xs sm:text-sm text-[#7A675B] mb-4">
                  {instructions}
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="comic-btn w-full py-3 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border comic-shadow font-chewy text-xl cursor-pointer"
                >
                  {gameIcon} Start Catching!
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live 24-Player Leaderboard Sidebar (when online) */}
        {isOnline && onlineLeaderboard && (
          <div className="w-full lg:w-64 bg-[#FFFDF7] rounded-2xl comic-border comic-shadow p-3 overflow-y-auto shrink-0">
            <h3 className="font-chewy text-base text-[#2B1E16] mb-2">Live Standings</h3>
            <div className="space-y-1.5">
              {onlineLeaderboard.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl comic-border text-xs font-nunito font-black ${
                    p.id === user.id ? 'bg-[#FFCE54]' : 'bg-[#FFF9EE]'
                  }`}
                >
                  <span className="truncate">
                    #{idx + 1} {p.name}
                  </span>
                  <span className="font-chewy text-sm text-[#DE3C4B]">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Touch Controls */}
      <div className="flex items-center justify-center gap-4 py-1">
        <button
          type="button"
          onPointerDown={() => setBasketX((prev) => Math.max(8, prev - 12))}
          className="comic-btn px-6 py-2.5 rounded-2xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm font-chewy text-base cursor-pointer"
        >
          ⬅ Slide Left (A)
        </button>
        <button
          type="button"
          onPointerDown={() => setBasketX((prev) => Math.min(92, prev + 12))}
          className="comic-btn px-6 py-2.5 rounded-2xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm font-chewy text-base cursor-pointer"
        >
          Slide Right (D) ➡
        </button>
      </div>
    </div>
  );
};
