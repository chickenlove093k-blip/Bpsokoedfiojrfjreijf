import React, { useState, useEffect, useRef } from 'react';
import { ChickenProfile } from '../../types';
import { Minigame } from '../../utils/minigames';
import { MinigameEngineConfig } from '../../utils/minigameEngines';
import { FullscreenButton } from '../FullscreenButton';
import { sounds } from '../../utils/audio';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';

interface PartySportsGameProps {
  game: Minigame;
  config: MinigameEngineConfig;
  user: ChickenProfile;
  onClose: () => void;
  onAwardEggs?: (count: number) => void;
}

const WHEEL_SLICES = [
  { label: '+15 Golden Eggs!', eggs: 15, color: '#FFCE54' },
  { label: 'Bawk Royalty Title!', eggs: 12, color: '#DE3C4B' },
  { label: '+10 Sweet Corn!', eggs: 10, color: '#2ECC71' },
  { label: 'Double Feather Luck!', eggs: 14, color: '#8E44AD' },
  { label: '+8 Bonus Eggs!', eggs: 8, color: '#FF9F1A' },
  { label: 'Club MVP Crown!', eggs: 20, color: '#2980B9' },
];

export const PartySportsGame: React.FC<PartySportsGameProps> = ({
  game,
  config,
  onClose,
  onAwardEggs,
}) => {
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const [lost, setLost] = useState(false);

  // WHEEL
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelResult, setWheelResult] = useState<string | null>(null);

  // ROULETTE (12 items, 2 splats)
  const [eggCarton, setEggCarton] = useState<{ opened: boolean; isSplat: boolean }[]>([]);

  // SPORTS METER (0-100)
  const [meterVal, setMeterVal] = useState(50);
  const meterDir = useRef(1);
  const [sportMsg, setSportMsg] = useState('Wait for the needle inside the GREEN zone!');

  // TUG & SPRINT
  const [tugPos, setTugPos] = useState(50);

  // RHYTHM
  const [rhythmNotes, setRhythmNotes] = useState<{ id: number; lane: number; y: number }[]>([]);
  const nextNoteId = useRef(1);

  // RED LIGHT
  const [isGreenLight, setIsGreenLight] = useState(true);
  const [progress, setProgress] = useState(0);

  // BINGO (25 numbers)
  const [bingoCard, setBingoCard] = useState<{ num: number; daubed: boolean }[]>([]);
  const [calledNum, setCalledNum] = useState<number | null>(null);

  // DRAW CANVAS
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawing = useRef(false);
  const [brushColor, setBrushColor] = useState('#DE3C4B');
  const [drawPromptIdx, setDrawPromptIdx] = useState(0);
  const DRAW_PROMPTS = ['Draw a Happy Chicken!', 'Draw a Golden Egg!', 'Draw a Red Barn!'];

  // RECIPE MAKER
  const [recipeStep, setRecipeStep] = useState(0);

  const initPartyGame = () => {
    setScore(0);
    setWon(false);
    setLost(false);
    setWheelResult(null);
    setWheelSpinning(false);
    setSportMsg('Hit the action button inside the GREEN sweet spot!');
    setTugPos(50);
    setProgress(0);
    setIsGreenLight(true);
    setRecipeStep(0);
    setCalledNum(null);
    setRhythmNotes([]);

    // Setup Roulette
    const splats = new Set<number>();
    while (splats.size < 2) splats.add(Math.floor(Math.random() * 12));
    setEggCarton(Array.from({ length: 12 }, (_, i) => ({ opened: false, isSplat: splats.has(i) })));

    // Setup Bingo
    const nums = Array.from({ length: 30 }, (_, i) => i + 1)
      .sort(() => Math.random() - 0.5)
      .slice(0, 25);
    setBingoCard(nums.map((n, i) => ({ num: n, daubed: i === 12 })));
  };

  useEffect(() => {
    initPartyGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id]);

  // SPORTS METER LOOP
  useEffect(() => {
    if (config.family !== 'sports_meter' || won || lost) return;
    const id = setInterval(() => {
      setMeterVal((v) => {
        let next = v + meterDir.current * 4.5;
        if (next >= 100) {
          next = 100;
          meterDir.current = -1;
        } else if (next <= 0) {
          next = 0;
          meterDir.current = 1;
        }
        return next;
      });
    }, 30);
    return () => clearInterval(id);
  }, [config.family, won, lost]);

  // TUG SPRINT AI PUSHBACK
  useEffect(() => {
    if (config.family !== 'tug_sprint' || won || lost) return;
    const id = setInterval(() => {
      setTugPos((p) => {
        const next = Math.max(0, p - 1.35);
        if (next <= 2) {
          sounds.playHonk();
          setLost(true);
        }
        return next;
      });
    }, 110);
    return () => clearInterval(id);
  }, [config.family, won, lost]);

  // RHYTHM LOOP
  useEffect(() => {
    if (config.family !== 'rhythm' || won || lost) return;
    let tick = 0;
    const id = setInterval(() => {
      tick += 1;
      setRhythmNotes((prev) => {
        const next = prev
          .map((n) => ({ ...n, y: n.y + 3.2 }))
          .filter((n) => n.y <= 98);
        if (tick % 13 === 0) {
          nextNoteId.current += 1;
          next.push({ id: nextNoteId.current, lane: Math.floor(Math.random() * 4), y: 0 });
        }
        return next;
      });
    }, 45);
    return () => clearInterval(id);
  }, [config.family, won, lost]);

  // RED LIGHT LOOP
  useEffect(() => {
    if (config.family !== 'red_light' || won || lost) return;
    const id = setInterval(() => {
      setIsGreenLight((prev) => {
        const next = !prev;
        if (!next) sounds.playHonk();
        else sounds.playPop();
        return next;
      });
    }, 1900);
    return () => clearInterval(id);
  }, [config.family, won, lost]);

  const finishWin = (eggs?: number) => {
    setWon(true);
    sounds.playBawk();
    onAwardEggs?.(eggs ?? game.eggReward);
  };

  return (
    <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-3 sm:p-5 select-none overflow-hidden">
      <div className="flex items-center justify-between pb-3 border-b-[2.5px] border-[#2B1E16] shrink-0">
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
              {config.instructions} · Made by Jesse Belk
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="bg-[#FFCE54] px-4 py-1.5 rounded-xl comic-border font-chewy text-lg">
            Score: {score}
          </div>
        </div>
      </div>

      {/* Main Game View */}
      <div
        className={`flex-1 my-3 rounded-3xl comic-border-thick comic-shadow-lg p-5 overflow-y-auto flex flex-col items-center justify-center relative bg-gradient-to-b ${config.bgGradient} ${
          config.nightMode ? 'text-white' : 'text-[#2B1E16]'
        }`}
      >
        {/* PRIZE WHEEL */}
        {config.family === 'wheel' && (
          <div className="flex flex-col items-center gap-5 text-center text-[#2B1E16]">
            <div className="relative">
              <div className="text-3xl mb-1">🔻</div>
              <div
                className="w-56 h-56 rounded-full comic-border-thick comic-shadow-lg flex items-center justify-center text-6xl bg-white transition-transform duration-[1800ms] ease-out"
                style={{ transform: `rotate(${wheelAngle}deg)` }}
              >
                🎡
              </div>
            </div>
            {wheelResult && (
              <div className="bg-[#FFCE54] px-5 py-2 rounded-2xl comic-border font-chewy text-2xl animate-bounce">
                {wheelResult}
              </div>
            )}
            <button
              type="button"
              disabled={wheelSpinning}
              onClick={() => {
                sounds.playPop();
                setWheelSpinning(true);
                const extra = 720 + Math.floor(Math.random() * 360);
                setWheelAngle((a) => a + extra);
                const prize = WHEEL_SLICES[Math.floor(Math.random() * WHEEL_SLICES.length)];
                setTimeout(() => {
                  setWheelSpinning(false);
                  setWheelResult(prize.label);
                  setScore(prize.eggs);
                  finishWin(prize.eggs);
                }, 1850);
              }}
              className="comic-btn px-8 py-3.5 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-2xl cursor-pointer"
            >
              {wheelSpinning ? 'Spinning...' : 'Spin Wheel of Feathers!'}
            </button>
          </div>
        )}

        {/* EGG ROULETTE / WIRE DEFUSE / ORACLE */}
        {config.family === 'roulette' && (
          <div className="max-w-md w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-5 text-center space-y-4">
            <div className="font-chewy text-xl">
              Goal: Pick {config.winGoal} safe eggs ({score}/{config.winGoal})
            </div>
            <div className="grid grid-cols-4 gap-3">
              {eggCarton.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (item.opened || won || lost) return;
                    const next = eggCarton.map((e, i) => (i === idx ? { ...e, opened: true } : e));
                    setEggCarton(next);
                    if (item.isSplat) {
                      sounds.playHonk();
                      setLost(true);
                    } else {
                      sounds.playEggPop();
                      const ns = score + 1;
                      setScore(ns);
                      if (ns >= config.winGoal) finishWin();
                    }
                  }}
                  className={`comic-btn h-16 rounded-2xl comic-border text-3xl cursor-pointer ${
                    item.opened
                      ? item.isSplat
                        ? 'bg-[#DE3C4B] text-white'
                        : 'bg-[#2ECC71] text-white'
                      : 'bg-[#FFF3D6] hover:bg-[#FFCE54]'
                  }`}
                >
                  {item.opened ? (item.isSplat ? config.hazardIcon : config.targetIcon) : config.heroIcon}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SPORTS TIMING METER */}
        {config.family === 'sports_meter' && (
          <div className="max-w-md w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-6 text-center space-y-5">
            <div className="text-5xl">{config.heroIcon} {config.targetIcon}</div>
            <div className="font-chewy text-xl text-[#DE3C4B]">{sportMsg}</div>
            <div className="text-xs font-nunito font-black">
              Hits: {score} / {config.winGoal}
            </div>
            <div className="h-9 bg-[#FFF3D6] rounded-full comic-border relative overflow-hidden">
              <div className="absolute inset-y-0 left-[38%] right-[38%] bg-[#2ECC71]/40 border-x-2 border-[#27AE60]" />
              <div
                className="absolute inset-y-0 w-3 bg-[#DE3C4B] rounded-full"
                style={{ left: `calc(${meterVal}% - 6px)` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (meterVal >= 36 && meterVal <= 64) {
                  sounds.playEggPop();
                  setSportMsg('PERFECT SWEET SPOT! +1');
                  const ns = score + 1;
                  setScore(ns);
                  if (ns >= config.winGoal) finishWin();
                } else {
                  sounds.playHonk();
                  setSportMsg('Missed the green zone! Watch the bar!');
                }
              }}
              className="comic-btn w-full py-3.5 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-2xl cursor-pointer"
            >
              {config.actionLabel}
            </button>
          </div>
        )}

        {/* TUG & SPRINT */}
        {config.family === 'tug_sprint' && (
          <div className="max-w-md w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-6 text-center space-y-5">
            <div className="flex justify-between font-chewy text-lg">
              <span>You {config.heroIcon}</span>
              <span>Goal: 95% {config.targetIcon}</span>
            </div>
            <div className="h-9 bg-[#FFF3D6] rounded-full comic-border relative overflow-hidden">
              <div
                className="h-full bg-[#2ECC71] transition-all duration-100"
                style={{ width: `${tugPos}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playPeck();
                setScore((s) => s + 1);
                setTugPos((p) => {
                  const next = Math.min(100, p + 6.5);
                  if (next >= 96) finishWin();
                  return next;
                });
              }}
              className="comic-btn w-full py-4 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border font-chewy text-2xl cursor-pointer"
            >
              {config.heroIcon} {config.actionLabel}
            </button>
          </div>
        )}

        {/* RHYTHM / KARAOKE */}
        {config.family === 'rhythm' && (
          <div className="max-w-md w-full flex flex-col gap-3">
            <div className="relative h-64 bg-[#0F172A] rounded-3xl comic-border overflow-hidden grid grid-cols-4">
              {[0, 1, 2, 3].map((l) => (
                <div key={l} className="border-r border-white/10 relative" />
              ))}
              <div className="absolute bottom-5 inset-x-0 h-8 bg-[#FFCE54]/25 border-y-2 border-[#FFCE54]" />
              {rhythmNotes.map((n) => (
                <div
                  key={n.id}
                  className="absolute text-2xl -translate-x-1/2"
                  style={{ left: `${n.lane * 25 + 12.5}%`, top: `${n.y}%` }}
                >
                  {config.targetIcon}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {['D', 'F', 'J', 'K'].map((keyLabel, laneIdx) => (
                <button
                  key={keyLabel}
                  type="button"
                  onPointerDown={() => {
                    const hit = rhythmNotes.find((n) => n.lane === laneIdx && n.y >= 62 && n.y <= 95);
                    if (hit) {
                      sounds.playEggPop();
                      setRhythmNotes((prev) => prev.filter((n) => n.id !== hit.id));
                      const ns = score + 1;
                      setScore(ns);
                      if (ns >= config.winGoal) finishWin();
                    } else {
                      sounds.playPeck();
                    }
                  }}
                  className="comic-btn py-3 rounded-xl bg-[#FFCE54] text-[#2B1E16] comic-border font-chewy text-xl cursor-pointer"
                >
                  🎵 {keyLabel}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* RED LIGHT GREEN LIGHT */}
        {config.family === 'red_light' && (
          <div className="max-w-md w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-6 text-center space-y-5">
            <div
              className={`py-3 rounded-2xl comic-border font-chewy text-2xl text-white ${
                isGreenLight ? 'bg-[#2ECC71]' : 'bg-[#DE3C4B] animate-pulse'
              }`}
            >
              {isGreenLight ? '🟢 GREEN LIGHT! CREEP!' : `🔴 RED LIGHT! ${config.hazardIcon} WATCHING!`}
            </div>
            <div className="h-8 bg-[#FFF3D6] rounded-full comic-border overflow-hidden">
              <div className="h-full bg-[#FFCE54]" style={{ width: `${progress}%` }} />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!isGreenLight) {
                  sounds.playHonk();
                  setLost(true);
                  return;
                }
                sounds.playPeck();
                setScore((s) => s + 10);
                setProgress((p) => {
                  const next = Math.min(100, p + 10);
                  if (next >= 100) finishWin();
                  return next;
                });
              }}
              className="comic-btn w-full py-4 rounded-2xl bg-[#2B1E16] text-[#FFCE54] comic-border font-chewy text-2xl cursor-pointer"
            >
              {config.heroIcon} {config.actionLabel}
            </button>
          </div>
        )}

        {/* BAWK BINGO */}
        {config.family === 'bingo' && (
          <div className="max-w-sm w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-4 text-center space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-chewy text-xl">
                Called: {calledNum ? `#${calledNum}` : 'Tap Call!'}
              </span>
              <button
                type="button"
                onClick={() => {
                  sounds.playCluck();
                  const remaining = bingoCard.filter((c) => !c.daubed);
                  if (remaining.length > 0) {
                    const pick = remaining[Math.floor(Math.random() * remaining.length)];
                    setCalledNum(pick.num);
                  }
                }}
                className="comic-btn px-4 py-1.5 rounded-xl bg-[#DE3C4B] text-white comic-border font-chewy cursor-pointer"
              >
                Call Number!
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {bingoCard.map((cell, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (cell.daubed || cell.num !== calledNum) return;
                    sounds.playEggPop();
                    const next = bingoCard.map((c, i) => (i === idx ? { ...c, daubed: true } : c));
                    setBingoCard(next);
                    const ns = score + 1;
                    setScore(ns);
                    // Check row win
                    for (let r = 0; r < 5; r++) {
                      if ([0, 1, 2, 3, 4].every((c) => next[r * 5 + c].daubed)) {
                        finishWin();
                        return;
                      }
                    }
                  }}
                  className={`h-12 rounded-xl comic-border font-chewy text-base cursor-pointer ${
                    cell.daubed ? 'bg-[#FFCE54]' : 'bg-[#FFFDF7] hover:bg-[#FFF3D6]'
                  }`}
                >
                  {cell.daubed ? '⭐' : cell.num}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* DRAWING CANVAS */}
        {config.family === 'draw_canvas' && (
          <div className="max-w-lg w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-4 text-center space-y-3">
            <div className="font-chewy text-xl text-[#DE3C4B]">
              {DRAW_PROMPTS[drawPromptIdx % DRAW_PROMPTS.length]}
            </div>
            <canvas
              ref={canvasRef}
              width={420}
              height={220}
              onPointerDown={(e) => {
                isDrawing.current = true;
                const ctx = e.currentTarget.getContext('2d');
                const rect = e.currentTarget.getBoundingClientRect();
                if (ctx) {
                  ctx.strokeStyle = brushColor;
                  ctx.lineWidth = 5;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(
                    ((e.clientX - rect.left) / rect.width) * 420,
                    ((e.clientY - rect.top) / rect.height) * 220
                  );
                }
              }}
              onPointerMove={(e) => {
                if (!isDrawing.current) return;
                const ctx = e.currentTarget.getContext('2d');
                const rect = e.currentTarget.getBoundingClientRect();
                if (ctx) {
                  ctx.lineTo(
                    ((e.clientX - rect.left) / rect.width) * 420,
                    ((e.clientY - rect.top) / rect.height) * 220
                  );
                  ctx.stroke();
                }
              }}
              onPointerUp={() => {
                isDrawing.current = false;
              }}
              className="w-full bg-[#FFFDF7] rounded-2xl comic-border touch-none cursor-crosshair"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {['#DE3C4B', '#FFCE54', '#2ECC71', '#2980B9', '#2B1E16'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setBrushColor(col)}
                    className="w-7 h-7 rounded-full comic-border cursor-pointer"
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.playEggPop();
                  const ctx = canvasRef.current?.getContext('2d');
                  if (ctx) ctx.clearRect(0, 0, 420, 220);
                  const ns = score + 1;
                  setScore(ns);
                  setDrawPromptIdx((i) => i + 1);
                  if (ns >= config.winGoal) finishWin();
                }}
                className="comic-btn px-5 py-1.5 rounded-xl bg-[#2ECC71] text-white comic-border font-chewy cursor-pointer"
              >
                Submit Sketch ({score}/{config.winGoal})
              </button>
            </div>
          </div>
        )}

        {/* RECIPE / BUILDER SEQUENCE */}
        {config.family === 'recipe_maker' && (
          <div className="max-w-md w-full bg-white text-[#2B1E16] rounded-3xl comic-border p-6 text-center space-y-4">
            <div className="font-chewy text-xl">
              Step {recipeStep + 1} of 4: Click{' '}
              <span className="text-[#DE3C4B]">
                {(config.customItems || ['Step 1', 'Step 2', 'Step 3', 'Step 4'])[recipeStep]}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(config.customItems || ['Step 1', 'Step 2', 'Step 3', 'Step 4']).map((stepName, idx) => (
                <button
                  key={stepName}
                  type="button"
                  onClick={() => {
                    if (idx === recipeStep) {
                      sounds.playEggPop();
                      const ns = score + 1;
                      setScore(ns);
                      if (idx === 3) finishWin();
                      else setRecipeStep(idx + 1);
                    } else {
                      sounds.playHonk();
                    }
                  }}
                  className={`comic-btn py-4 px-3 rounded-2xl comic-border font-chewy text-base cursor-pointer ${
                    idx < recipeStep
                      ? 'bg-[#2ECC71] text-white'
                      : 'bg-[#FFF3D6] hover:bg-[#FFCE54]'
                  }`}
                >
                  {idx < recipeStep ? `✅ ${stepName}` : stepName}
                </button>
              ))}
            </div>
          </div>
        )}

        {(won || lost) && (
          <div className="absolute inset-0 bg-[#FDF8EB]/90 text-[#2B1E16] flex items-center justify-center p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <Trophy className={`w-12 h-12 mx-auto mb-2 ${won ? 'text-[#FFCE54]' : 'text-[#DE3C4B]'}`} />
              <h3 className="font-chewy text-3xl mb-1">{won ? 'Party Champion!' : 'Oh Cluck!'}</h3>
              <p className="font-nunito font-bold text-xs text-[#7A675B] mb-4">
                {won ? `Awesome win in ${game.title}! (+${game.eggReward} Golden Eggs!)` : 'Better luck next round!'}
              </p>
              <button
                type="button"
                onClick={initPartyGame}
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
