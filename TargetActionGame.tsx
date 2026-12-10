import React, { useState, useEffect, useRef } from 'react';
import { ChickenProfile } from '../../types';
import { Minigame } from '../../utils/minigames';
import { MinigameEngineConfig } from '../../utils/minigameEngines';
import { FullscreenButton } from '../FullscreenButton';
import { sounds } from '../../utils/audio';
import { ArrowLeft, RotateCcw, Trophy, Play, Clock } from 'lucide-react';

interface TargetActionGameProps {
  game: Minigame;
  config: MinigameEngineConfig;
  user: ChickenProfile;
  onClose: () => void;
  onAwardEggs?: (count: number) => void;
}

interface FloatingTarget {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  icon: string;
  isHazard: boolean;
}

export const TargetActionGame: React.FC<TargetActionGameProps> = ({
  game,
  config,
  onClose,
  onAwardEggs,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);

  // Whack Grid State (9 holes)
  const [holes, setHoles] = useState<Array<{ icon: string; isHazard: boolean } | null>>(Array(9).fill(null));
  // Shooter & Slice targets
  const [targets, setTargets] = useState<FloatingTarget[]>([]);
  const nextId = useRef(1);
  const scoreRef = useRef(0);

  const resetGame = () => {
    setScore(0);
    scoreRef.current = 0;
    setTimeLeft(25);
    setGameOver(false);
    setWon(false);
    setHoles(Array(9).fill(null));
    setTargets([]);
    setIsPlaying(true);
  };

  // Countdown timer
  useEffect(() => {
    if (!isPlaying || gameOver) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setGameOver(true);
          if (scoreRef.current >= config.winGoal) {
            setWon(true);
            sounds.playBawk();
            onAwardEggs?.(game.eggReward);
          } else {
            sounds.playHonk();
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, gameOver, config.winGoal, game.eggReward, onAwardEggs]);

  // Whack-a-hole loop
  useEffect(() => {
    if (!isPlaying || gameOver || config.family !== 'whack') return;
    const id = setInterval(() => {
      setHoles(() => {
        const arr: ({ icon: string; isHazard: boolean } | null)[] = Array(9).fill(null);
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const slot = Math.floor(Math.random() * 9);
          const isHazard = Math.random() < 0.25;
          arr[slot] = {
            icon: isHazard ? config.hazardIcon : config.targetIcon,
            isHazard,
          };
        }
        return arr;
      });
    }, 680);
    return () => clearInterval(id);
  }, [isPlaying, gameOver, config.family, config.targetIcon, config.hazardIcon]);

  // Shooter & Slice floating target physics loop
  useEffect(() => {
    if (!isPlaying || gameOver || (config.family !== 'shooter' && config.family !== 'slice')) return;
    const id = setInterval(() => {
      setTargets((prev) => {
        const next: FloatingTarget[] = [];
        if (prev.length < 7 && Math.random() < 0.32) {
          nextId.current += 1;
          const isHazard = Math.random() < 0.22;
          const pool = config.customItems || [config.targetIcon];
          const chosenIcon = isHazard
            ? config.hazardIcon
            : pool[Math.floor(Math.random() * pool.length)];
          next.push({
            id: nextId.current,
            x: 10 + Math.random() * 80,
            y: config.family === 'slice' ? 92 : 8,
            vx: (Math.random() - 0.5) * 2.2,
            vy: config.family === 'slice' ? -(4.5 + Math.random() * 2.5) : 1.3 + Math.random() * 1.4,
            icon: chosenIcon,
            isHazard,
          });
        }
        for (const t of prev) {
          const nx = Math.max(6, Math.min(94, t.x + t.vx));
          const ny = t.y + t.vy;
          const nvy = config.family === 'slice' ? t.vy + 0.16 : t.vy;
          if (ny >= -5 && ny <= 102) {
            next.push({ ...t, x: nx, y: ny, vy: nvy });
          }
        }
        return next;
      });
    }, 45);
    return () => clearInterval(id);
  }, [isPlaying, gameOver, config.family, config.targetIcon, config.hazardIcon, config.customItems]);

  const handleHit = (isHazard: boolean, removeTargetId?: number, holeIdx?: number) => {
    if (!isPlaying || gameOver) return;
    if (isHazard) {
      sounds.playHonk();
      scoreRef.current = Math.max(0, scoreRef.current - 2);
      setScore(scoreRef.current);
    } else {
      sounds.playEggPop();
      scoreRef.current += 1;
      setScore(scoreRef.current);
      if (scoreRef.current >= config.winGoal) {
        setWon(true);
        setGameOver(true);
        sounds.playBawk();
        onAwardEggs?.(game.eggReward);
      }
    }
    if (typeof removeTargetId === 'number') {
      setTargets((prev) => prev.filter((t) => t.id !== removeTargetId));
    }
    if (typeof holeIdx === 'number') {
      setHoles((prev) => prev.map((h, i) => (i === holeIdx ? null : h)));
    }
  };

  return (
    <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-3 sm:p-5 select-none">
      <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#FFF3D6] comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h2 className="font-chewy text-xl sm:text-2xl leading-tight">
              {game.icon} {game.title}
            </h2>
            <p className="text-[11px] font-nunito font-bold text-[#7A675B]">
              Target: {config.winGoal} hits · +{game.eggReward} Flock Eggs · Made by Jesse Belk
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="bg-white px-3 py-1.5 rounded-xl comic-border font-chewy text-base flex items-center gap-1">
            <Clock className="w-4 h-4 text-[#DE3C4B]" /> {timeLeft}s
          </div>
          <div className="bg-[#FFCE54] px-4 py-1.5 rounded-xl comic-border font-chewy text-xl tabular-nums">
            {score} / {config.winGoal}
          </div>
        </div>
      </div>

      {/* Main Playfield */}
      <div
        className={`flex-1 relative my-3 rounded-3xl comic-border-thick comic-shadow-lg overflow-hidden bg-gradient-to-b ${config.bgGradient} ${
          config.nightMode ? 'text-white' : 'text-[#2B1E16]'
        }`}
      >
        {config.family === 'whack' ? (
          <div className="h-full max-w-xl mx-auto p-6 grid grid-cols-3 gap-4 place-items-center">
            {holes.map((hole, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => hole && handleHit(hole.isHazard, undefined, idx)}
                className="comic-btn w-full h-24 sm:h-28 rounded-3xl bg-[#8D6E63]/35 comic-border flex items-center justify-center text-4xl sm:text-5xl cursor-pointer hover:brightness-105"
              >
                {hole ? (
                  <span className="animate-bounce">{hole.icon}</span>
                ) : (
                  <span className="text-xl opacity-30">🕳️</span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="absolute inset-0">
            {targets.map((t) => (
              <button
                key={t.id}
                type="button"
                onPointerDown={() => handleHit(t.isHazard, t.id)}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-white/90 hover:scale-110 comic-border comic-shadow-sm flex items-center justify-center text-3xl cursor-crosshair transition-transform"
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
              >
                {t.icon}
              </button>
            ))}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-3xl pointer-events-none">
              {config.heroIcon}
            </div>
          </div>
        )}

        {/* Start Overlay */}
        {!isPlaying && !gameOver && (
          <div className="absolute inset-0 bg-[#FDF8EB]/90 text-[#2B1E16] flex items-center justify-center p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <div className="text-4xl mb-1">{game.icon}</div>
              <h3 className="font-chewy text-3xl mb-1">{game.title}</h3>
              <p className="font-nunito font-bold text-xs sm:text-sm text-[#7A675B] mb-4">
                {config.instructions}
              </p>
              <button
                type="button"
                onClick={resetGame}
                className="comic-btn w-full py-3 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" /> {config.actionLabel}
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 bg-[#FDF8EB]/92 text-[#2B1E16] flex items-center justify-center p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <Trophy className={`w-12 h-12 mx-auto mb-2 ${won ? 'text-[#FFCE54]' : 'text-[#DE3C4B]'}`} />
              <h3 className="font-chewy text-3xl mb-1">{won ? 'Sharpshooter Winner!' : 'Time Up!'}</h3>
              <p className="font-nunito font-bold text-xs text-[#7A675B] mb-4">
                You scored {score} / {config.winGoal} {won ? `(+${game.eggReward} Golden Eggs!)` : ''}
              </p>
              <button
                type="button"
                onClick={resetGame}
                className="comic-btn px-6 py-2.5 rounded-2xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border font-chewy text-base inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
