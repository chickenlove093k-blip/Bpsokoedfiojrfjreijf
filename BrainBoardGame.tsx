import React, { useState, useEffect, useCallback } from 'react';
import { ChickenProfile } from '../../types';
import { Minigame } from '../../utils/minigames';
import { MinigameEngineConfig } from '../../utils/minigameEngines';
import { FullscreenButton } from '../FullscreenButton';
import { sounds } from '../../utils/audio';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';

interface BrainBoardGameProps {
  game: Minigame;
  config: MinigameEngineConfig;
  user: ChickenProfile;
  onClose: () => void;
  onAwardEggs?: (count: number) => void;
}

const WORD_PUZZLES = [
  { word: 'ROOSTER', clue: 'Alarm clock bird of the barn!' },
  { word: 'FEATHER', clue: 'Soft plumage covering a chicken.' },
  { word: 'SUNRISE', clue: 'When the flock wakes up early.' },
  { word: 'POPCORN', clue: 'Exploding hot barnyard movie snack!' },
  { word: 'SCARECROW', clue: 'Flannel guardian of the cornfield.' },
  { word: 'TRIVIA', clue: 'Fun quiz game with questions!' },
  { word: 'CHICKEN', clue: 'Every Bawk Club member!' },
];

export const BrainBoardGame: React.FC<BrainBoardGameProps> = ({
  game,
  config,
  onClose,
  onAwardEggs,
}) => {
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const [lost, setLost] = useState(false);
  const [statusMsg, setStatusMsg] = useState(config.instructions);

  // 1. MEMORY MATCH
  const [cards, setCards] = useState<{ id: number; icon: string; flipped: boolean; matched: boolean }[]>([]);
  const [picked, setPicked] = useState<number[]>([]);

  // 2. SIMON SOUND MEMORY
  const [simonSeq, setSimonSeq] = useState<number[]>([0]);
  const [simonInputIdx, setSimonInputIdx] = useState(0);
  const [simonFlash, setSimonFlash] = useState<number | null>(null);
  const [simonShowing, setSimonShowing] = useState(false);

  // 3. WORD SCRAMBLE
  const [wordIdx, setWordIdx] = useState(0);
  const [shuffledLetters, setShuffledLetters] = useState<string[]>([]);
  const [typedWord, setTypedWord] = useState('');

  // 4. MATH / COUNTING BLITZ
  const [mathQ, setMathQ] = useState<{ q: string; opts: number[]; correct: number }>({
    q: '3 + 4 = ?',
    opts: [6, 7, 8, 9],
    correct: 7,
  });

  // 5. SLIDING PUZZLE (3x3)
  const [sliderTiles, setSliderTiles] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 0, 8]);

  // 6. SHELL SHUFFLE
  const [peaCup, setPeaCup] = useState(1);
  const [cupReveal, setCupReveal] = useState(true);
  const [shufflingText, setShufflingText] = useState('Watch closely!');

  // 7. HIDDEN OBJECT SEARCH (4x4 grid)
  const [searchGrid, setSearchGrid] = useState<{ icon: string; found: boolean; isTarget: boolean }[]>([]);

  // 8. SORT MATCH
  const [sortPrompt, setSortPrompt] = useState('🥚');

  // 9. TIC TAC TOE
  const [tttBoard, setTttBoard] = useState<(null | '🥚' | '🦊')[]>(Array(9).fill(null));

  // 10. CONNECT FOUR (6 rows x 7 cols)
  const [c4Board, setC4Board] = useState<(null | 'Y' | 'R')[][]>(
    Array.from({ length: 6 }, () => Array(7).fill(null))
  );

  // 11. SNAKE
  const [snake, setSnake] = useState<{ x: number; y: number }[]>([
    { x: 4, y: 4 },
    { x: 3, y: 4 },
  ]);
  const [snakeDir, setSnakeDir] = useState<{ x: number; y: number }>({ x: 1, y: 0 });
  const [wormPos, setWormPos] = useState<{ x: number; y: number }>({ x: 7, y: 4 });

  // 12. BREAKOUT
  const [bricks, setBricks] = useState<boolean[]>(Array(18).fill(true));
  const [bPaddleX, setBPaddleX] = useState(50);
  const [bBall, setBBall] = useState({ x: 50, y: 70, vx: 2.2, vy: -2.4 });

  // 13. GRID BATTLE (5x5 Battleship / Chess / Checkers hunt)
  const [battleGrid, setBattleGrid] = useState<{ revealed: boolean; hasTarget: boolean }[]>([]);

  // 14. PIPE ROTATE (3x3)
  const [pipeAngles, setPipeAngles] = useState<number[]>([90, 0, 90, 180, 90, 0, 90, 180, 0]);

  // 15. MAZE (7x7)
  const [mazePos, setMazePos] = useState({ x: 0, y: 0 });

  const markWin = useCallback(
    (msg: string) => {
      if (won) return;
      setWon(true);
      setStatusMsg(msg);
      sounds.playBawk();
      onAwardEggs?.(game.eggReward);
    },
    [won, game.eggReward, onAwardEggs]
  );

  const generateMath = useCallback(() => {
    const a = 2 + Math.floor(Math.random() * 14);
    const b = 2 + Math.floor(Math.random() * 11);
    const isMul = game.id === 'math_peck_quiz' && Math.random() < 0.4;
    const ans = isMul ? a * Math.min(b, 6) : a + b;
    const q = isMul
      ? `${a} × ${Math.min(b, 6)} = ?`
      : config.heroIcon === '🐥'
      ? `${'🐥'.repeat(Math.min(a, 8))} + ${b} chicks = ?`
      : `${a} + ${b} = ?`;
    const realAns = config.heroIcon === '🐥' ? Math.min(a, 8) + b : ans;
    const opts = Array.from(
      new Set([realAns, realAns + 1, Math.max(1, realAns - 1), realAns + 3])
    ).sort(() => Math.random() - 0.5);
    setMathQ({ q, opts, correct: realAns });
  }, [game.id, config.heroIcon]);

  const initFamilyState = useCallback(() => {
    setScore(0);
    setWon(false);
    setLost(false);
    setStatusMsg(config.instructions);

    if (config.family === 'memory') {
      const icons = config.customItems || ['🐔', '🐥', '🥚', '🌽', '🦊', '🚜', '🌻', '🏆'];
      const deck = [...icons, ...icons]
        .sort(() => Math.random() - 0.5)
        .map((icon, idx) => ({ id: idx, icon, flipped: false, matched: false }));
      setCards(deck);
      setPicked([]);
    } else if (config.family === 'word_scramble') {
      const w = WORD_PUZZLES[0];
      setWordIdx(0);
      setTypedWord('');
      setShuffledLetters(w.word.split('').sort(() => Math.random() - 0.5));
    } else if (config.family === 'math_blitz') {
      generateMath();
    } else if (config.family === 'slider') {
      setSliderTiles([1, 2, 3, 4, 5, 6, 0, 7, 8]);
    } else if (config.family === 'shell_shuffle') {
      setPeaCup(Math.floor(Math.random() * 3));
      setCupReveal(true);
      setShufflingText('Memorize where the Golden Pea hides, then click Shuffle!');
    } else if (config.family === 'hidden_search') {
      const decoys = config.customItems || ['🌾', '🍂', '🌿', '🪵'];
      const targetSpots = new Set<number>();
      while (targetSpots.size < config.winGoal) {
        targetSpots.add(Math.floor(Math.random() * 16));
      }
      setSearchGrid(
        Array.from({ length: 16 }, (_, idx) => ({
          icon: targetSpots.has(idx)
            ? config.targetIcon
            : decoys[Math.floor(Math.random() * decoys.length)],
          isTarget: targetSpots.has(idx),
          found: false,
        }))
      );
    } else if (config.family === 'sort_match') {
      const items = config.customItems || ['🥚', '🌟', '🫐', '🍓'];
      setSortPrompt(items[Math.floor(Math.random() * items.length)]);
    } else if (config.family === 'tic_tac_toe') {
      setTttBoard(Array(9).fill(null));
    } else if (config.family === 'connect_four') {
      setC4Board(Array.from({ length: 6 }, () => Array(7).fill(null)));
    } else if (config.family === 'snake') {
      setSnake([
        { x: 4, y: 4 },
        { x: 3, y: 4 },
      ]);
      setSnakeDir({ x: 1, y: 0 });
      setWormPos({ x: 7, y: 4 });
    } else if (config.family === 'breakout') {
      setBricks(Array(18).fill(true));
      setBPaddleX(50);
      setBBall({ x: 50, y: 72, vx: 2.3, vy: -2.5 });
    } else if (config.family === 'grid_battle') {
      const targets = new Set<number>();
      while (targets.size < 5) targets.add(Math.floor(Math.random() * 25));
      setBattleGrid(
        Array.from({ length: 25 }, (_, i) => ({ revealed: false, hasTarget: targets.has(i) }))
      );
    } else if (config.family === 'pipe_rotate') {
      setPipeAngles([90, 90, 0, 180, 90, 90, 0, 180, 90]);
    } else if (config.family === 'maze') {
      setMazePos({ x: 0, y: 0 });
    } else if (config.family === 'simon') {
      setSimonSeq([Math.floor(Math.random() * 4)]);
      setSimonInputIdx(0);
    }
  }, [config, generateMath]);

  useEffect(() => {
    initFamilyState();
  }, [initFamilyState]);

  // SNAKE LOOP
  useEffect(() => {
    if (config.family !== 'snake' || won || lost) return;
    const id = setInterval(() => {
      setSnake((prev) => {
        const head = { x: prev[0].x + snakeDir.x, y: prev[0].y + snakeDir.y };
        if (head.x < 0 || head.x >= 10 || head.y < 0 || head.y >= 10 || prev.some((s) => s.x === head.x && s.y === head.y)) {
          sounds.playHonk();
          setLost(true);
          return prev;
        }
        const ate = head.x === wormPos.x && head.y === wormPos.y;
        const nextSnake = ate ? [head, ...prev] : [head, ...prev.slice(0, -1)];
        if (ate) {
          sounds.playEggPop();
          setWormPos({ x: Math.floor(Math.random() * 10), y: Math.floor(Math.random() * 10) });
          setScore((s) => {
            const ns = s + 1;
            if (ns >= config.winGoal) markWin('Full Belly! Snake Winner!');
            return ns;
          });
        }
        return nextSnake;
      });
    }, 240);
    return () => clearInterval(id);
  }, [config.family, snakeDir, wormPos, won, lost, config.winGoal, markWin]);

  // BREAKOUT LOOP
  useEffect(() => {
    if (config.family !== 'breakout' || won || lost) return;
    const id = setInterval(() => {
      setBBall((b) => {
        let { x, y, vx, vy } = b;
        x += vx;
        y += vy;
        if (x <= 3 || x >= 97) vx = -vx;
        if (y <= 4) vy = Math.abs(vy);
        if (y >= 84 && y <= 91 && Math.abs(x - bPaddleX) < 16) {
          vy = -Math.abs(vy);
          vx = ((x - bPaddleX) / 14) * 3.2;
          sounds.playPeck();
        }
        if (y > 98) {
          sounds.playHonk();
          setLost(true);
        }
        // Hit bricks
        if (y < 38) {
          const col = Math.min(5, Math.max(0, Math.floor((x / 100) * 6)));
          const row = Math.min(2, Math.max(0, Math.floor(((y - 6) / 30) * 3)));
          const idx = row * 6 + col;
          setBricks((prev) => {
            if (!prev[idx]) return prev;
            vy = Math.abs(vy);
            sounds.playEggPop();
            const updated = prev.map((v, i) => (i === idx ? false : v));
            const broken = updated.filter((v) => !v).length;
            setScore(broken);
            if (broken >= 12) markWin('All Bricks Smashed!');
            return updated;
          });
        }
        return { x, y, vx, vy };
      });
    }, 35);
    return () => clearInterval(id);
  }, [config.family, bPaddleX, won, lost, markWin]);

  const playSimonSequence = (seq: number[]) => {
    setSimonShowing(true);
    seq.forEach((pad, idx) => {
      setTimeout(() => {
        setSimonFlash(pad);
        if (pad === 0) sounds.playBawk();
        if (pad === 1) sounds.playCluck();
        if (pad === 2) sounds.playHonk();
        if (pad === 3) sounds.playPeck();
        setTimeout(() => setSimonFlash(null), 320);
        if (idx === seq.length - 1) setSimonShowing(false);
      }, idx * 580);
    });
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
              {statusMsg} · Made by Jesse Belk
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

      {/* Main Game Container */}
      <div
        className={`flex-1 my-3 rounded-3xl comic-border-thick comic-shadow-lg p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-center relative bg-gradient-to-b ${config.bgGradient}`}
      >
        {/* MEMORY MATCH */}
        {config.family === 'memory' && (
          <div className="grid grid-cols-4 gap-3 max-w-md w-full">
            {cards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  if (c.flipped || c.matched || picked.length >= 2) return;
                  sounds.playPeck();
                  const nextCards = cards.map((card, i) => (i === idx ? { ...card, flipped: true } : card));
                  const nextPicked = [...picked, idx];
                  setCards(nextCards);
                  setPicked(nextPicked);
                  if (nextPicked.length === 2) {
                    const [a, b] = nextPicked;
                    if (nextCards[a].icon === nextCards[b].icon) {
                      sounds.playEggPop();
                      const matchedCards = nextCards.map((card, i) =>
                        i === a || i === b ? { ...card, matched: true } : card
                      );
                      setCards(matchedCards);
                      setPicked([]);
                      const matches = matchedCards.filter((m) => m.matched).length / 2;
                      setScore(matches);
                      if (matches >= 8) markWin('All 8 Pairs Matched!');
                    } else {
                      setTimeout(() => {
                        setCards((curr) =>
                          curr.map((card, i) => (i === a || i === b ? { ...card, flipped: false } : card))
                        );
                        setPicked([]);
                      }, 650);
                    }
                  }
                }}
                className={`comic-btn h-20 rounded-2xl comic-border text-3xl flex items-center justify-center cursor-pointer ${
                  c.flipped || c.matched ? 'bg-[#FFCE54]' : 'bg-white hover:bg-[#FFF3D6]'
                }`}
              >
                {c.flipped || c.matched ? c.icon : '🥚'}
              </button>
            ))}
          </div>
        )}

        {/* SIMON SOUND MEMORY */}
        {config.family === 'simon' && (
          <div className="flex flex-col items-center gap-4 max-w-sm w-full">
            <button
              type="button"
              onClick={() => playSimonSequence(simonSeq)}
              className="comic-btn px-6 py-2 rounded-xl bg-[#2B1E16] text-[#FFCE54] comic-border font-chewy text-base cursor-pointer"
            >
              🔊 Play Pattern ({simonSeq.length} notes)
            </button>
            <div className="grid grid-cols-2 gap-3 w-full">
              {[
                { label: 'BAWK!', bg: 'bg-[#FF4757]' },
                { label: 'CLUCK', bg: 'bg-[#8E44AD]' },
                { label: 'HONK', bg: 'bg-[#FF9F1A]' },
                { label: 'PECK', bg: 'bg-[#2ECC71]' },
              ].map((pad, idx) => (
                <button
                  key={pad.label}
                  type="button"
                  disabled={simonShowing}
                  onClick={() => {
                    if (idx === 0) sounds.playBawk();
                    if (idx === 1) sounds.playCluck();
                    if (idx === 2) sounds.playHonk();
                    if (idx === 3) sounds.playPeck();
                    if (simonSeq[simonInputIdx] === idx) {
                      if (simonInputIdx + 1 === simonSeq.length) {
                        const ns = score + 1;
                        setScore(ns);
                        if (ns >= config.winGoal) {
                          markWin('Audio Memory Champion!');
                        } else {
                          const nextSeq = [...simonSeq, Math.floor(Math.random() * 4)];
                          setSimonSeq(nextSeq);
                          setSimonInputIdx(0);
                          setTimeout(() => playSimonSequence(nextSeq), 500);
                        }
                      } else {
                        setSimonInputIdx(simonInputIdx + 1);
                      }
                    } else {
                      sounds.playHonk();
                      setLost(true);
                    }
                  }}
                  className={`comic-btn h-24 rounded-2xl comic-border font-chewy text-xl text-white cursor-pointer transition-all ${pad.bg} ${
                    simonFlash === idx ? 'scale-105 ring-4 ring-white brightness-125' : ''
                  }`}
                >
                  {pad.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* WORD SCRAMBLE & RIDDLES */}
        {config.family === 'word_scramble' && (
          <div className="bg-white rounded-3xl comic-border p-6 max-w-md w-full text-center space-y-4">
            <div className="text-xs font-nunito font-black text-[#DE3C4B]">
              Clue {wordIdx + 1}/{config.winGoal}: {WORD_PUZZLES[wordIdx % WORD_PUZZLES.length].clue}
            </div>
            <div className="min-h-12 bg-[#FFF3D6] rounded-xl comic-border flex items-center justify-center font-chewy text-2xl tracking-widest px-3">
              {typedWord || '_ _ _ _'}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {shuffledLetters.map((ltr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    sounds.playPeck();
                    const nextTyped = typedWord + ltr;
                    setTypedWord(nextTyped);
                    const target = WORD_PUZZLES[wordIdx % WORD_PUZZLES.length].word;
                    if (nextTyped === target) {
                      sounds.playEggPop();
                      const ns = score + 1;
                      setScore(ns);
                      if (ns >= config.winGoal) {
                        markWin('Master Word Clucker!');
                      } else {
                        const nxt = wordIdx + 1;
                        setWordIdx(nxt);
                        setTypedWord('');
                        setShuffledLetters(
                          WORD_PUZZLES[nxt % WORD_PUZZLES.length].word.split('').sort(() => Math.random() - 0.5)
                        );
                      }
                    } else if (!target.startsWith(nextTyped)) {
                      sounds.playHonk();
                      setTypedWord('');
                    }
                  }}
                  className="comic-btn w-11 h-11 rounded-xl bg-[#FFCE54] hover:bg-[#FFC024] comic-border font-chewy text-xl cursor-pointer"
                >
                  {ltr}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTypedWord('')}
              className="text-xs font-nunito font-black underline text-[#7A675B] cursor-pointer"
            >
              Clear Letters
            </button>
          </div>
        )}

        {/* MATH / COUNTING BLITZ */}
        {config.family === 'math_blitz' && (
          <div className="bg-white rounded-3xl comic-border p-6 max-w-md w-full text-center space-y-5">
            <div className="font-chewy text-3xl text-[#2B1E16]">{mathQ.q}</div>
            <div className="grid grid-cols-2 gap-3">
              {mathQ.opts.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    if (opt === mathQ.correct) {
                      sounds.playEggPop();
                      const ns = score + 1;
                      setScore(ns);
                      if (ns >= config.winGoal) markWin('Math Genius Hen!');
                      else generateMath();
                    } else {
                      sounds.playHonk();
                    }
                  }}
                  className="comic-btn py-4 rounded-2xl bg-[#FFCE54] hover:bg-[#FFC024] comic-border font-chewy text-2xl cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SLIDING PUZZLE */}
        {config.family === 'slider' && (
          <div className="grid grid-cols-3 gap-2.5 max-w-xs w-full bg-white p-4 rounded-3xl comic-border">
            {sliderTiles.map((tile, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const emptyIdx = sliderTiles.indexOf(0);
                  const r1 = Math.floor(idx / 3), c1 = idx % 3;
                  const r2 = Math.floor(emptyIdx / 3), c2 = emptyIdx % 3;
                  if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) {
                    sounds.playPeck();
                    const next = [...sliderTiles];
                    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
                    setSliderTiles(next);
                    setScore((s) => s + 1);
                    if (next.slice(0, 8).every((v, i) => v === i + 1)) {
                      markWin('Barn Mosaic Restored!');
                    }
                  }
                }}
                className={`h-20 rounded-2xl font-chewy text-2xl comic-border cursor-pointer ${
                  tile === 0 ? 'bg-[#FFF3D6]/50 border-dashed' : 'bg-[#FFCE54] hover:bg-[#FFC024]'
                }`}
              >
                {tile === 0 ? '' : tile}
              </button>
            ))}
          </div>
        )}

        {/* SHELL SHUFFLE */}
        {config.family === 'shell_shuffle' && (
          <div className="bg-white rounded-3xl comic-border p-6 max-w-md w-full text-center space-y-5">
            <p className="font-chewy text-xl">{shufflingText}</p>
            <div className="flex justify-center gap-6">
              {[0, 1, 2].map((cupIdx) => (
                <button
                  key={cupIdx}
                  type="button"
                  onClick={() => {
                    if (cupReveal) return;
                    setCupReveal(true);
                    if (cupIdx === peaCup) {
                      sounds.playEggPop();
                      const ns = score + 1;
                      setScore(ns);
                      setShufflingText('Found the Golden Pea! +1');
                      if (ns >= config.winGoal) markWin('Eagle-Eyed Winner!');
                    } else {
                      sounds.playHonk();
                      setShufflingText('Empty shell! Try again!');
                    }
                  }}
                  className="comic-btn w-24 h-24 rounded-3xl bg-[#FDEBD0] hover:bg-[#FFCE54] comic-border text-5xl flex items-center justify-center cursor-pointer"
                >
                  {cupReveal ? (cupIdx === peaCup ? '🟡' : '🥥') : '🌰'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playPop();
                setCupReveal(false);
                setPeaCup(Math.floor(Math.random() * 3));
                setShufflingText('Shuffled! Pick the shell with the Golden Pea!');
              }}
              className="comic-btn px-6 py-2.5 rounded-2xl bg-[#DE3C4B] text-white comic-border font-chewy text-lg cursor-pointer"
            >
              Shuffle Shells!
            </button>
          </div>
        )}

        {/* HIDDEN SEARCH */}
        {config.family === 'hidden_search' && (
          <div className="grid grid-cols-4 gap-2.5 max-w-md w-full bg-white p-4 rounded-3xl comic-border">
            {searchGrid.map((cell, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (cell.found) return;
                  if (cell.isTarget) {
                    sounds.playEggPop();
                    setSearchGrid((prev) => prev.map((c, i) => (i === idx ? { ...c, found: true } : c)));
                    const ns = score + 1;
                    setScore(ns);
                    if (ns >= config.winGoal) markWin('Found Every Hidden Prize!');
                  } else {
                    sounds.playPeck();
                  }
                }}
                className={`comic-btn h-16 rounded-2xl comic-border text-3xl flex items-center justify-center cursor-pointer ${
                  cell.found ? 'bg-[#2ECC71] text-white' : 'bg-[#FFFDF7] hover:bg-[#FFCE54]'
                }`}
              >
                {cell.found ? '✅' : cell.icon}
              </button>
            ))}
          </div>
        )}

        {/* SORT MATCH */}
        {config.family === 'sort_match' && (
          <div className="bg-white rounded-3xl comic-border p-6 max-w-md w-full text-center space-y-5">
            <div className="text-xs font-nunito font-black text-[#7A675B]">TAP THE MATCHING BIN FOR:</div>
            <div className="text-6xl animate-bounce">{sortPrompt}</div>
            <div className="grid grid-cols-4 gap-2.5">
              {(config.customItems || ['🥚', '🌟', '🫐', '🍓']).map((bin, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (bin === sortPrompt) {
                      sounds.playEggPop();
                      const ns = score + 1;
                      setScore(ns);
                      const items = config.customItems || ['🥚', '🌟', '🫐', '🍓'];
                      setSortPrompt(items[Math.floor(Math.random() * items.length)]);
                      if (ns >= config.winGoal) markWin('Master Sorter!');
                    } else {
                      sounds.playHonk();
                    }
                  }}
                  className="comic-btn py-4 rounded-2xl bg-[#FFF3D6] hover:bg-[#FFCE54] comic-border text-3xl cursor-pointer"
                >
                  {bin}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TIC TAC TOE */}
        {config.family === 'tic_tac_toe' && (
          <div className="grid grid-cols-3 gap-3 max-w-xs w-full bg-white p-4 rounded-3xl comic-border">
            {tttBoard.map((val, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (val || won || lost) return;
                  sounds.playPeck();
                  const next = [...tttBoard];
                  next[idx] = '🥚';
                  const lines = [
                    [0, 1, 2], [3, 4, 5], [6, 7, 8],
                    [0, 3, 6], [1, 4, 7], [2, 5, 8],
                    [0, 4, 8], [2, 4, 6],
                  ];
                  if (lines.some(([a, b, c]) => next[a] === '🥚' && next[b] === '🥚' && next[c] === '🥚')) {
                    setTttBoard(next);
                    setScore(1);
                    markWin('3 Golden Eggs in a Row!');
                    return;
                  }
                  const empties = next.map((v, i) => (v === null ? i : -1)).filter((v) => v >= 0);
                  if (empties.length === 0) {
                    setTttBoard(next);
                    setStatusMsg('Draw! Hit Restart!');
                    return;
                  }
                  const foxMove = empties[Math.floor(Math.random() * empties.length)];
                  next[foxMove] = '🦊';
                  setTttBoard(next);
                  if (lines.some(([a, b, c]) => next[a] === '🦊' && next[b] === '🦊' && next[c] === '🦊')) {
                    setLost(true);
                  }
                }}
                className="comic-btn h-20 rounded-2xl bg-[#FFFDF7] hover:bg-[#FFCE54] comic-border text-4xl cursor-pointer"
              >
                {val || ''}
              </button>
            ))}
          </div>
        )}

        {/* CONNECT FOUR */}
        {config.family === 'connect_four' && (
          <div className="bg-[#2980B9] p-3 rounded-3xl comic-border">
            <div className="grid grid-cols-7 gap-1.5">
              {c4Board.map((row, rIdx) =>
                row.map((cell, cIdx) => (
                  <button
                    key={`${rIdx}_${cIdx}`}
                    type="button"
                    onClick={() => {
                      if (won || lost) return;
                      const next = c4Board.map((r) => [...r]);
                      let placedRow = -1;
                      for (let r = 5; r >= 0; r--) {
                        if (!next[r][cIdx]) {
                          next[r][cIdx] = 'Y';
                          placedRow = r;
                          break;
                        }
                      }
                      if (placedRow < 0) return;
                      sounds.playEggPop();
                      // Check simple 4-in-row for 'Y'
                      const checkWin = (p: 'Y' | 'R') => {
                        for (let r = 0; r < 6; r++) {
                          for (let c = 0; c < 7; c++) {
                            if (
                              (c + 3 < 7 && next[r][c] === p && next[r][c + 1] === p && next[r][c + 2] === p && next[r][c + 3] === p) ||
                              (r + 3 < 6 && next[r][c] === p && next[r + 1][c] === p && next[r + 2][c] === p && next[r + 3][c] === p) ||
                              (r + 3 < 6 && c + 3 < 7 && next[r][c] === p && next[r + 1][c + 1] === p && next[r + 2][c + 2] === p && next[r + 3][c + 3] === p) ||
                              (r + 3 < 6 && c - 3 >= 0 && next[r][c] === p && next[r + 1][c - 1] === p && next[r + 2][c - 2] === p && next[r + 3][c - 3] === p)
                            ) return true;
                          }
                        }
                        return false;
                      };
                      if (checkWin('Y')) {
                        setC4Board(next);
                        setScore(4);
                        markWin('Connect 4 Golden Eggs!');
                        return;
                      }
                      const validCols = [0, 1, 2, 3, 4, 5, 6].filter((col) => !next[0][col]);
                      if (validCols.length > 0) {
                        const bc = validCols[Math.floor(Math.random() * validCols.length)];
                        for (let r = 5; r >= 0; r--) {
                          if (!next[r][bc]) {
                            next[r][bc] = 'R';
                            break;
                          }
                        }
                      }
                      setC4Board(next);
                      if (checkWin('R')) setLost(true);
                    }}
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full comic-border flex items-center justify-center text-lg cursor-pointer ${
                      cell === 'Y' ? 'bg-[#FFCE54]' : cell === 'R' ? 'bg-[#DE3C4B]' : 'bg-white'
                    }`}
                  >
                    {cell === 'Y' ? '🥚' : cell === 'R' ? '🔴' : ''}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* SNAKE */}
        {config.family === 'snake' && (
          <div className="flex flex-col items-center gap-3">
            <div className="grid grid-cols-10 gap-0.5 bg-[#2B1E16] p-2 rounded-2xl comic-border">
              {Array.from({ length: 100 }, (_, i) => {
                const x = i % 10;
                const y = Math.floor(i / 10);
                const isSnake = snake.some((s) => s.x === x && s.y === y);
                const isWorm = wormPos.x === x && wormPos.y === y;
                return (
                  <div
                    key={i}
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded flex items-center justify-center text-sm ${
                      isSnake ? 'bg-[#2ECC71]' : 'bg-[#FFFDF7]'
                    }`}
                  >
                    {isSnake ? '🐥' : isWorm ? '🪱' : ''}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setSnakeDir({ x: -1, y: 0 })} className="comic-btn px-4 py-2 rounded-xl bg-white comic-border font-chewy cursor-pointer">⬅</button>
              <button type="button" onClick={() => setSnakeDir({ x: 0, y: -1 })} className="comic-btn px-4 py-2 rounded-xl bg-white comic-border font-chewy cursor-pointer">⬆</button>
              <button type="button" onClick={() => setSnakeDir({ x: 0, y: 1 })} className="comic-btn px-4 py-2 rounded-xl bg-white comic-border font-chewy cursor-pointer">⬇</button>
              <button type="button" onClick={() => setSnakeDir({ x: 1, y: 0 })} className="comic-btn px-4 py-2 rounded-xl bg-white comic-border font-chewy cursor-pointer">➡</button>
            </div>
          </div>
        )}

        {/* BREAKOUT */}
        {config.family === 'breakout' && (
          <div
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setBPaddleX(Math.max(12, Math.min(88, ((e.clientX - r.left) / r.width) * 100)));
            }}
            className="relative w-full max-w-lg h-80 bg-[#FFFDF7] rounded-3xl comic-border overflow-hidden touch-none"
          >
            <div className="grid grid-cols-6 gap-1.5 p-3">
              {bricks.map((alive, idx) => (
                <div
                  key={idx}
                  className={`h-6 rounded-lg border-2 border-[#2B1E16] transition-opacity ${
                    alive ? 'bg-[#DE3C4B]' : 'opacity-0'
                  }`}
                />
              ))}
            </div>
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 text-xl pointer-events-none"
              style={{ left: `${bBall.x}%`, top: `${bBall.y}%` }}
            >
              🥚
            </div>
            <div
              className="absolute bottom-3 -translate-x-1/2 w-24 h-4 rounded-full bg-[#FFCE54] comic-border"
              style={{ left: `${bPaddleX}%` }}
            />
          </div>
        )}

        {/* GRID BATTLE (BATTLESHIP / CHESS / CHECKERS) */}
        {config.family === 'grid_battle' && (
          <div className="grid grid-cols-5 gap-2 max-w-sm w-full bg-white p-4 rounded-3xl comic-border">
            {battleGrid.map((cell, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (cell.revealed || won) return;
                  setBattleGrid((prev) => prev.map((c, i) => (i === idx ? { ...c, revealed: true } : c)));
                  if (cell.hasTarget) {
                    sounds.playEggPop();
                    const ns = score + 1;
                    setScore(ns);
                    if (ns >= config.winGoal) markWin('Board Victory!');
                  } else {
                    sounds.playPeck();
                  }
                }}
                className={`comic-btn h-14 rounded-xl comic-border text-2xl cursor-pointer ${
                  cell.revealed
                    ? cell.hasTarget
                      ? 'bg-[#2ECC71] text-white'
                      : 'bg-[#EDE3D2]'
                    : 'bg-[#FFF3D6] hover:bg-[#FFCE54]'
                }`}
              >
                {cell.revealed ? (cell.hasTarget ? config.targetIcon : config.hazardIcon) : '❓'}
              </button>
            ))}
          </div>
        )}

        {/* PIPE / GEAR / MIRROR ROTATE */}
        {config.family === 'pipe_rotate' && (
          <div className="flex flex-col items-center gap-3">
            <div className="text-xs font-nunito font-black">Rotate every segment straight (0°) to connect Start → Finish!</div>
            <div className="grid grid-cols-3 gap-2.5 bg-white p-4 rounded-3xl comic-border">
              {pipeAngles.map((ang, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    sounds.playPeck();
                    const next = pipeAngles.map((a, i) => (i === idx ? (a + 90) % 360 : a));
                    setPipeAngles(next);
                    const aligned = next.filter((a) => a === 0 || a === 180).length;
                    setScore(aligned);
                    if (aligned === 9) markWin('All Channels Connected!');
                  }}
                  className={`comic-btn w-20 h-20 rounded-2xl comic-border flex items-center justify-center text-3xl cursor-pointer ${
                    ang === 0 || ang === 180 ? 'bg-[#2ECC71]/25' : 'bg-[#FFF3D6]'
                  }`}
                >
                  <span style={{ transform: `rotate(${ang}deg)`, display: 'inline-block' }}>═</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MAZE EXPLORER */}
        {config.family === 'maze' && (
          <div className="flex flex-col items-center gap-3">
            <div className="grid grid-cols-5 gap-1.5 bg-white p-3 rounded-3xl comic-border">
              {Array.from({ length: 25 }, (_, i) => {
                const x = i % 5;
                const y = Math.floor(i / 5);
                const isWall = (x === 1 && y < 3) || (x === 3 && y > 1);
                const isHero = mazePos.x === x && mazePos.y === y;
                const isGoal = x === 4 && y === 4;
                return (
                  <div
                    key={i}
                    className={`w-12 h-12 rounded-xl comic-border flex items-center justify-center text-2xl ${
                      isWall ? 'bg-[#2B1E16]' : isGoal ? 'bg-[#FFCE54]' : 'bg-[#FFFDF7]'
                    }`}
                  >
                    {isHero ? config.heroIcon : isGoal ? config.targetIcon : isWall ? config.hazardIcon : ''}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2">
              {[
                { label: '⬅', dx: -1, dy: 0 },
                { label: '⬆', dx: 0, dy: -1 },
                { label: '⬇', dx: 0, dy: 1 },
                { label: '➡', dx: 1, dy: 0 },
              ].map((mv) => (
                <button
                  key={mv.label}
                  type="button"
                  onClick={() => {
                    const nx = mazePos.x + mv.dx;
                    const ny = mazePos.y + mv.dy;
                    if (nx < 0 || nx > 4 || ny < 0 || ny > 4) return;
                    if ((nx === 1 && ny < 3) || (nx === 3 && ny > 1)) {
                      sounds.playHonk();
                      return;
                    }
                    sounds.playPeck();
                    setMazePos({ x: nx, y: ny });
                    setScore((s) => s + 1);
                    if (nx === 4 && ny === 4) markWin('Maze Cleared!');
                  }}
                  className="comic-btn px-4 py-2 rounded-xl bg-white comic-border font-chewy text-lg cursor-pointer"
                >
                  {mv.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {(won || lost) && (
          <div className="absolute inset-0 bg-[#FDF8EB]/90 flex items-center justify-center p-6 text-center">
            <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
              <Trophy className={`w-12 h-12 mx-auto mb-2 ${won ? 'text-[#FFCE54]' : 'text-[#DE3C4B]'}`} />
              <h3 className="font-chewy text-3xl mb-1">{won ? 'Brilliant Victory!' : 'Nice Try!'}</h3>
              <p className="font-nunito font-bold text-xs text-[#7A675B] mb-4">
                {won ? `You conquered ${game.title} and earned +${game.eggReward} golden eggs!` : 'Ready for a rematch?'}
              </p>
              <button
                type="button"
                onClick={initFamilyState}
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
