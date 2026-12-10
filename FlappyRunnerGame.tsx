import React, { useState, useEffect, useRef } from 'react';
import { ChickenProfile } from '../../types';
import { Minigame } from '../../utils/minigames';
import { MinigameEngineConfig } from '../../utils/minigameEngines';
import { FullscreenButton } from '../FullscreenButton';
import { sounds } from '../../utils/audio';
import { ArrowLeft, RotateCcw, Trophy, Play } from 'lucide-react';

interface FlappyRunnerGameProps {
  game: Minigame;
  config: MinigameEngineConfig;
  user: ChickenProfile;
  onClose: () => void;
  onAwardEggs?: (count: number) => void;
}

interface Obstacle {
  id: number;
  x: number;
  gapY: number;
  lane: number;
  isBonus?: boolean;
  passed?: boolean;
}

export const FlappyRunnerGame: React.FC<FlappyRunnerGameProps> = ({
  game,
  config,
  onClose,
  onAwardEggs,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [score, setScore] = useState(0);

  // Flappy & Runner states
  const [heroY, setHeroY] = useState(config.family === 'flappy' ? 45 : 78);
  const heroYRef = useRef(heroY);
  const vyRef = useRef(0);

  // Lane dodge state (0..3)
  const [heroLane, setHeroLane] = useState(1);
  const heroLaneRef = useRef(1);

  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const nextIdRef = useRef(1);
  const scoreRef = useRef(0);

  const resetGame = () => {
    setScore(0);
    scoreRef.current = 0;
    setObstacles([]);
    setGameOver(false);
    setWon(false);
    const startY = config.family === 'flappy' ? 45 : 78;
    heroYRef.current = startY;
    setHeroY(startY);
    vyRef.current = 0;
    heroLaneRef.current = 1;
    setHeroLane(1);
    setIsPlaying(true);
  };

  const triggerAction = () => {
    if (!isPlaying || gameOver) return;
    if (config.family === 'flappy') {
      sounds.playPeck();
      vyRef.current = -3.8;
    } else if (config.family === 'runner') {
      if (heroYRef.current >= 74) {
        sounds.playPop();
        vyRef.current = -6.2;
      }
    }
  };

  const moveLane = (delta: number) => {
    if (!isPlaying || gameOver) return;
    sounds.playPeck();
    const next = Math.max(0, Math.min(3, heroLaneRef.current + delta));
    heroLaneRef.current = next;
    setHeroLane(next);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (config.family === 'lane_dodge') {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          moveLane(-1);
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          moveLane(1);
        }
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        triggerAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (!isPlaying || gameOver) return;

    let tick = 0;
    const interval = setInterval(() => {
      tick += 1;

      if (config.family === 'flappy') {
        vyRef.current = Math.min(4.8, vyRef.current + 0.34);
        heroYRef.current = Math.max(5, Math.min(92, heroYRef.current + vyRef.current));
        setHeroY(heroYRef.current);

        if (heroYRef.current >= 91) {
          sounds.playHonk();
          setGameOver(true);
          return;
        }
      } else if (config.family === 'runner') {
        vyRef.current += 0.52;
        heroYRef.current = Math.min(78, heroYRef.current + vyRef.current);
        if (heroYRef.current >= 78) {
          heroYRef.current = 78;
          vyRef.current = 0;
        }
        setHeroY(heroYRef.current);
      }

      setObstacles((prev) => {
        const next: Obstacle[] = [];
        const spawnRate = config.family === 'lane_dodge' ? 16 : 28;
        if (tick % spawnRate === 0) {
          nextIdRef.current += 1;
          next.push({
            id: nextIdRef.current,
            x: 102,
            gapY: 22 + Math.floor(Math.random() * 48),
            lane: Math.floor(Math.random() * 4),
            isBonus: config.family === 'lane_dodge' && Math.random() < 0.38,
            passed: false,
          });
        }

        for (const obs of prev) {
          const speed = config.family === 'lane_dodge' ? 3.2 : 2.6;
          const nx = obs.x - speed;
          if (nx < -12) continue;

          // Collision checks
          if (config.family === 'flappy') {
            if (nx > 14 && nx < 24) {
              const inGap = heroYRef.current > obs.gapY - 16 && heroYRef.current < obs.gapY + 16;
              if (!inGap) {
                sounds.playHonk();
                setGameOver(true);
              }
            }
            if (!obs.passed && nx < 14) {
              obs.passed = true;
              sounds.playEggPop();
              scoreRef.current += 1;
              setScore(scoreRef.current);
            }
          } else if (config.family === 'runner') {
            if (nx > 14 && nx < 22 && heroYRef.current > 65) {
              sounds.playHonk();
              setGameOver(true);
            }
            if (!obs.passed && nx < 14) {
              obs.passed = true;
              sounds.playPop();
              scoreRef.current += 1;
              setScore(scoreRef.current);
            }
          } else if (config.family === 'lane_dodge') {
            if (nx > 13 && nx < 24 && obs.lane === heroLaneRef.current && !obs.passed) {
              obs.passed = true;
              if (obs.isBonus) {
                sounds.playEggPop();
                scoreRef.current += 1;
                setScore(scoreRef.current);
                continue;
              } else {
                sounds.playHonk();
                setGameOver(true);
              }
            }
            if (!obs.isBonus && !obs.passed && nx < 13) {
              obs.passed = true;
              scoreRef.current += 1;
              setScore(scoreRef.current);
            }
          }

          next.push({ ...obs, x: nx });
        }

        if (scoreRef.current >= config.winGoal) {
          sounds.playBawk();
          setWon(true);
          setGameOver(true);
          onAwardEggs?.(game.eggReward);
        }

        return next;
      });
    }, 45);

    return () => clearInterval(interval);
  }, [isPlaying, gameOver, config.family, config.winGoal, game.eggReward, onAwardEggs]);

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
              Goal: {config.winGoal} pts · +{game.eggReward} Flock Eggs · Made by Jesse Belk
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="bg-[#FFCE54] px-4 py-1.5 rounded-xl comic-border font-chewy text-xl tabular-nums">
            {score} / {config.winGoal}
          </div>
        </div>
      </div>

      {/* Interactive Arena */}
      <div
        onPointerDown={config.family !== 'lane_dodge' ? triggerAction : undefined}
        className={`flex-1 relative my-3 rounded-3xl comic-border-thick comic-shadow-lg overflow-hidden bg-gradient-to-b ${config.bgGradient} touch-none cursor-pointer`}
      >
        {config.family === 'lane_dodge' ? (
          <div className="absolute inset-0 flex flex-col">
            {[0, 1, 2, 3].map((laneIdx) => (
              <div
                key={laneIdx}
                onClick={() => {
                  if (isPlaying && !gameOver) {
                    heroLaneRef.current = laneIdx;
                    setHeroLane(laneIdx);
                    sounds.playPeck();
                  }
                }}
                className="flex-1 border-b border-dashed border-[#2B1E16]/25 relative flex items-center"
              >
                {heroLane === laneIdx && (
                  <div className="absolute left-[16%] text-3xl sm:text-4xl transition-all drop-shadow">
                    {config.heroIcon}
                  </div>
                )}
              </div>
            ))}
            {obstacles.map((obs) => (
              <div
                key={obs.id}
                className="absolute -translate-y-1/2 text-3xl pointer-events-none"
                style={{ left: `${obs.x}%`, top: `${obs.lane * 25 + 12.5}%` }}
              >
                {obs.isBonus ? config.targetIcon : config.hazardIcon}
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Ground line */}
            <div className="absolute bottom-0 inset-x-0 h-[14%] bg-[#8D6E63]/30 border-t-[3px] border-[#2B1E16]/40" />

            {/* Hero */}
            <div
              className="absolute left-[17%] -translate-x-1/2 -translate-y-1/2 text-4xl drop-shadow transition-transform pointer-events-none"
              style={{ top: `${heroY}%` }}
            >
              {config.heroIcon}
            </div>

            {/* Obstacles */}
            {obstacles.map((obs) =>
              config.family === 'flappy' ? (
                <React.Fragment key={obs.id}>
                  <div
                    className="absolute top-0 w-10 bg-[#8B4513] comic-border rounded-b-xl flex items-end justify-center pb-1 text-lg"
                    style={{ left: `${obs.x}%`, height: `${Math.max(8, obs.gapY - 17)}%` }}
                  >
                    {config.hazardIcon}
                  </div>
                  <div
                    className="absolute bottom-0 w-10 bg-[#8B4513] comic-border rounded-t-xl flex items-start justify-center pt-1 text-lg"
                    style={{ left: `${obs.x}%`, top: `${Math.min(88, obs.gapY + 17)}%` }}
                  >
                    {config.hazardIcon}
                  </div>
                </React.Fragment>
              ) : (
                <div
                  key={obs.id}
                  className="absolute bottom-[14%] text-3xl sm:text-4xl -translate-x-1/2"
                  style={{ left: `${obs.x}%` }}
                >
                  {config.hazardIcon}
                </div>
              )
            )}
          </>
        )}

        {/* Start / End Overlays */}
        {!isPlaying && !gameOver && (
          <div className="absolute inset-0 bg-[#FDF8EB]/90 flex items-center justify-center p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <div className="text-4xl mb-1">{game.icon}</div>
              <h3 className="font-chewy text-3xl mb-1">{game.title}</h3>
              <p className="font-nunito font-bold text-xs sm:text-sm text-[#7A675B] mb-4">
                {config.instructions}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetGame();
                }}
                className="comic-btn w-full py-3 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" /> {config.actionLabel}
              </button>
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-[#FDF8EB]/92 flex items-center justify-center p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <Trophy className={`w-12 h-12 mx-auto mb-2 ${won ? 'text-[#FFCE54]' : 'text-[#DE3C4B]'}`} />
              <h3 className="font-chewy text-3xl mb-1">
                {won ? 'Victory! Winner!' : 'Bonk! Try Again!'}
              </h3>
              <p className="font-nunito font-bold text-xs text-[#7A675B] mb-4">
                Score: {score} / {config.winGoal} {won ? `(+${game.eggReward} Golden Eggs!)` : ''}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetGame();
                }}
                className="comic-btn px-6 py-2.5 rounded-2xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border font-chewy text-base inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-center gap-3">
        {config.family === 'lane_dodge' ? (
          <>
            <button
              type="button"
              onClick={() => moveLane(-1)}
              className="comic-btn px-6 py-2.5 rounded-2xl bg-white hover:bg-[#FFF3D6] comic-border font-chewy text-base cursor-pointer"
            >
              ⬆ Lane Up
            </button>
            <button
              type="button"
              onClick={() => moveLane(1)}
              className="comic-btn px-6 py-2.5 rounded-2xl bg-white hover:bg-[#FFF3D6] comic-border font-chewy text-base cursor-pointer"
            >
              ⬇ Lane Down
            </button>
          </>
        ) : (
          <button
            type="button"
            onPointerDown={triggerAction}
            className="comic-btn px-10 py-3 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-xl cursor-pointer"
          >
            {config.heroIcon} {config.actionLabel} (Space / Tap)
          </button>
        )}
      </div>
    </div>
  );
};
