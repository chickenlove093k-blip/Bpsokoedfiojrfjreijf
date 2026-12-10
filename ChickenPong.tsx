import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChickenProfile, OnlineGameRoom } from '../../types';
import { ChickenAvatar } from '../ChickenAvatar';
import { FullscreenButton } from '../FullscreenButton';
import { sounds } from '../../utils/audio';
import { evaluatePongScore } from '../../utils/minigames';
import { coopSocket } from '../../utils/coopSocket';
import { ArrowLeft, RotateCcw, Volume2, VolumeX, Sparkles, Users, Trophy, Play } from 'lucide-react';

interface ChickenPongProps {
  user: ChickenProfile;
  onClose: () => void;
  onPostChallenge?: (gameTitle: string) => void;
  onAwardEggs?: (count: number) => void;
  onlineRoom?: OnlineGameRoom | null;
  gameTitle?: string;
  gameIcon?: string;
  ballIcon?: string;
  courtBg?: string;
}

const COURT_WIDTH = 700;
const COURT_HEIGHT = 420;
const PADDLE_HEIGHT = 80;
const PADDLE_WIDTH = 16;
const BALL_SIZE = 18;
const PADDLE_SPEED = 7.5;
const BALL_INITIAL_SPEED = 6.5;

export const ChickenPong: React.FC<ChickenPongProps> = ({
  user,
  onClose,
  onPostChallenge,
  onAwardEggs,
  onlineRoom,
  gameTitle = 'Chicken Pong',
  gameIcon = '🏓',
  ballIcon = '🥚',
  courtBg = '#FFFDF7',
}) => {
  const isOnline = Boolean(onlineRoom);

  const [gameMode, setGameMode] = useState<'ai' | '2player'>('ai');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [p1Score, setP1Score] = useState<number>(0);
  const [p2Score, setP2Score] = useState<number>(0);
  const [winner, setWinner] = useState<'player1' | 'player2' | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sounds.getMuted());
  const [challengeSent, setChallengeSent] = useState<boolean>(false);

  const [p1Y, setP1Y] = useState<number>(COURT_HEIGHT / 2 - PADDLE_HEIGHT / 2);
  const [p2Y, setP2Y] = useState<number>(COURT_HEIGHT / 2 - PADDLE_HEIGHT / 2);
  const [ball, setBall] = useState<{ x: number; y: number; vx: number; vy: number }>({
    x: COURT_WIDTH / 2,
    y: COURT_HEIGHT / 2,
    vx: BALL_INITIAL_SPEED,
    vy: 2,
  });

  const p1YRef = useRef(p1Y);
  const p2YRef = useRef(p2Y);
  const ballRef = useRef(ball);
  const p1ScoreRef = useRef(p1Score);
  const p2ScoreRef = useRef(p2Score);
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const lastPaddleSentAt = useRef<number>(0);

  p1YRef.current = p1Y;
  p2YRef.current = p2Y;
  ballRef.current = ball;
  p1ScoreRef.current = p1Score;
  p2ScoreRef.current = p2Score;

  // Keyboard listener (works for both local and online!)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      if (['ArrowUp', 'ArrowDown', 'w', 's', 'W', 'S'].includes(e.key)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Online Paddle Input Loop
  useEffect(() => {
    if (!isOnline || !onlineRoom || onlineRoom.status !== 'playing') return;

    const myPlayer = onlineRoom.players.find((p) => p.id === user.id);
    if (!myPlayer) return;

    const interval = setInterval(() => {
      const up = keysPressed.current['w'] || keysPressed.current['arrowup'];
      const down = keysPressed.current['s'] || keysPressed.current['arrowdown'];
      if (!up && !down) return;

      const nextY = Math.max(
        0,
        Math.min(COURT_HEIGHT - PADDLE_HEIGHT, p1YRef.current + (up ? -PADDLE_SPEED : PADDLE_SPEED))
      );
      p1YRef.current = nextY;
      setP1Y(nextY);

      const now = Date.now();
      if (now - lastPaddleSentAt.current >= 28) {
        lastPaddleSentAt.current = now;
        coopSocket.sendPaddleY(onlineRoom.roomId, user.id, nextY);
      }
    }, 25);

    return () => clearInterval(interval);
  }, [isOnline, onlineRoom, user.id]);

  // Local Game Loop (when not inside an onlineRoom)
  const resetBall = useCallback((serveToP2: boolean) => {
    const angle = (Math.random() * 0.7 - 0.35) * Math.PI;
    const speed = BALL_INITIAL_SPEED;
    const dir = serveToP2 ? 1 : -1;
    const next = {
      x: COURT_WIDTH / 2,
      y: COURT_HEIGHT / 2,
      vx: dir * speed * Math.cos(angle),
      vy: speed * Math.sin(angle),
    };
    ballRef.current = next;
    setBall(next);
  }, []);

  const resetLocalGame = () => {
    setP1Score(0);
    setP2Score(0);
    p1ScoreRef.current = 0;
    p2ScoreRef.current = 0;
    setWinner(null);
    setP1Y(COURT_HEIGHT / 2 - PADDLE_HEIGHT / 2);
    setP2Y(COURT_HEIGHT / 2 - PADDLE_HEIGHT / 2);
    resetBall(Math.random() > 0.5);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (isOnline || !isPlaying || winner) return;

    let animId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const delta = Math.min((now - lastTime) / 16.666, 2.0);
      lastTime = now;

      let nextP1Y = p1YRef.current;
      if (keysPressed.current['w'] || (gameMode === 'ai' && keysPressed.current['arrowup'])) {
        nextP1Y -= PADDLE_SPEED * delta;
      }
      if (keysPressed.current['s'] || (gameMode === 'ai' && keysPressed.current['arrowdown'])) {
        nextP1Y += PADDLE_SPEED * delta;
      }
      nextP1Y = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, nextP1Y));
      p1YRef.current = nextP1Y;
      setP1Y(nextP1Y);

      let nextP2Y = p2YRef.current;
      if (keysPressed.current['arrowup']) nextP2Y -= PADDLE_SPEED * delta;
      if (keysPressed.current['arrowdown']) nextP2Y += PADDLE_SPEED * delta;
      nextP2Y = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, nextP2Y));
      p2YRef.current = nextP2Y;
      setP2Y(nextP2Y);

      let { x, y, vx, vy } = ballRef.current;
      x += vx * delta;
      y += vy * delta;

      if (y <= BALL_SIZE / 2) {
        y = BALL_SIZE / 2;
        vy = Math.abs(vy);
        sounds.playPop();
      } else if (y >= COURT_HEIGHT - BALL_SIZE / 2) {
        y = COURT_HEIGHT - BALL_SIZE / 2;
        vy = -Math.abs(vy);
        sounds.playPop();
      }

      const p1Left = 28;
      const p1Right = p1Left + PADDLE_WIDTH;
      if (
        vx < 0 &&
        x - BALL_SIZE / 2 <= p1Right &&
        x + BALL_SIZE / 2 >= p1Left &&
        y >= nextP1Y - 4 &&
        y <= nextP1Y + PADDLE_HEIGHT + 4
      ) {
        vx = Math.min(13, Math.abs(vx) * 1.05);
        vy = ((y - (nextP1Y + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)) * 6.5;
        x = p1Right + BALL_SIZE / 2;
        sounds.playPeck();
      }

      const p2Right = COURT_WIDTH - 28;
      const p2Left = p2Right - PADDLE_WIDTH;
      if (
        vx > 0 &&
        x + BALL_SIZE / 2 >= p2Left &&
        x - BALL_SIZE / 2 <= p2Right &&
        y >= nextP2Y - 4 &&
        y <= nextP2Y + PADDLE_HEIGHT + 4
      ) {
        vx = -Math.min(13, Math.abs(vx) * 1.05);
        vy = ((y - (nextP2Y + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)) * 6.5;
        x = p2Left - BALL_SIZE / 2;
        sounds.playPeck();
      }

      if (x < 0) {
        sounds.playCluck();
        const nextP2Score = p2ScoreRef.current + 1;
        p2ScoreRef.current = nextP2Score;
        setP2Score(nextP2Score);
        const res = evaluatePongScore(p1ScoreRef.current, nextP2Score, 5);
        if (res.gameOver) {
          setWinner(res.winner);
          return;
        }
        resetBall(false);
        animId = requestAnimationFrame(loop);
        return;
      }

      if (x > COURT_WIDTH) {
        sounds.playEggPop();
        const nextP1Score = p1ScoreRef.current + 1;
        p1ScoreRef.current = nextP1Score;
        setP1Score(nextP1Score);
        const res = evaluatePongScore(nextP1Score, p2ScoreRef.current, 5);
        if (res.gameOver) {
          setWinner(res.winner);
          sounds.playBawk();
          onAwardEggs?.(10);
          return;
        }
        resetBall(true);
        animId = requestAnimationFrame(loop);
        return;
      }

      ballRef.current = { x, y, vx, vy };
      setBall({ x, y, vx, vy });
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isOnline, isPlaying, winner, gameMode, resetBall, onAwardEggs]);

  const handleCourtPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = ((e.clientY - rect.top) / rect.height) * COURT_HEIGHT - PADDLE_HEIGHT / 2;
    const clamped = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, relY));

    if (isOnline && onlineRoom && onlineRoom.status === 'playing') {
      p1YRef.current = clamped;
      setP1Y(clamped);
      const now = Date.now();
      if (now - lastPaddleSentAt.current >= 28) {
        lastPaddleSentAt.current = now;
        coopSocket.sendPaddleY(onlineRoom.roomId, user.id, clamped);
      }
    } else if (!isOnline && isPlaying) {
      p1YRef.current = clamped;
      setP1Y(clamped);
    }
  };

  const nudgePaddle = (target: 'p1' | 'p2', deltaY: number) => {
    sounds.playPeck();
    if (isOnline && onlineRoom) {
      const next = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, p1YRef.current + deltaY));
      p1YRef.current = next;
      setP1Y(next);
      coopSocket.sendPaddleY(onlineRoom.roomId, user.id, next);
      return;
    }
    if (target === 'p1') {
      const next = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, p1YRef.current + deltaY));
      p1YRef.current = next;
      setP1Y(next);
    } else {
      const next = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, p2YRef.current + deltaY));
      p2YRef.current = next;
      setP2Y(next);
    }
  };

  // Compute displayed scores & paddles from either onlineRoom or local state
  const leftScore = isOnline && onlineRoom?.pong ? onlineRoom.pong.leftScore : p1Score;
  const rightScore = isOnline && onlineRoom?.pong ? onlineRoom.pong.rightScore : p2Score;
  const displayBallX = isOnline && onlineRoom?.pong ? onlineRoom.pong.ballX : ball.x;
  const displayBallY = isOnline && onlineRoom?.pong ? onlineRoom.pong.ballY : ball.y;

  const leftTeamPlayers = isOnline && onlineRoom ? onlineRoom.players.filter((p) => p.team === 'left') : [];
  const rightTeamPlayers = isOnline && onlineRoom ? onlineRoom.players.filter((p) => p.team === 'right') : [];

  return (
    <div className="flex flex-col h-full coop-dots-pattern text-[#2B1E16] p-3 sm:p-5 select-none overflow-hidden">
      {/* Top Header Bar (Original Bawk Club Bright Comic Style!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-[2.5px] border-[#2B1E16]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h2 className="font-chewy text-xl sm:text-2xl text-[#2B1E16] leading-tight flex items-center gap-2">
              <span>{gameIcon} {isOnline ? onlineRoom?.gameTitle : gameTitle}</span>
              <span className="text-[11px] font-nunito font-black bg-[#DE3C4B] text-white px-2.5 py-0.5 rounded-full comic-border">
                {isOnline ? `ONLINE · ${onlineRoom?.players.length}/${onlineRoom?.maxPlayers}` : '2P / AI'}
              </span>
            </h2>
            <p className="text-[11px] font-nunito font-bold text-[#7A675B]">
              First team to 5 eggs wins · Made by Jesse Belk
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isOnline && (
            <div className="flex bg-[#FFF3D6] rounded-xl p-1 comic-border">
              <button
                type="button"
                onClick={() => {
                  setGameMode('ai');
                  resetLocalGame();
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-nunito font-black transition-colors cursor-pointer ${
                  gameMode === 'ai' ? 'bg-[#FFCE54] text-[#2B1E16] comic-border' : 'text-[#7A675B]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> 1P Practice
              </button>
              <button
                type="button"
                onClick={() => {
                  setGameMode('2player');
                  resetLocalGame();
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-nunito font-black transition-colors cursor-pointer ${
                  gameMode === '2player' ? 'bg-[#FFCE54] text-[#2B1E16] comic-border' : 'text-[#7A675B]'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Local 2P
              </button>
            </div>
          )}

          <FullscreenButton />

          <button
            type="button"
            onClick={() => setIsMuted(sounds.toggleMute())}
            className="comic-btn p-2 rounded-xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm cursor-pointer"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-[#DE3C4B]" /> : <Volume2 className="w-4 h-4 text-[#2ECC71]" />}
          </button>
        </div>
      </div>

      {/* Original Bawk Club Butter-Yellow Scoreboard Card */}
      <div className="flex items-center justify-between py-2.5 px-4 sm:px-8 bg-[#FFCE54] rounded-2xl comic-border comic-shadow-sm my-3">
        {/* Left Team */}
        <div className="flex items-center gap-2.5 min-w-0">
          <ChickenAvatar feathers={user.feathers} accessory={user.accessory} size="sm" />
          <div className="min-w-0">
            <div className="font-chewy text-base sm:text-lg text-[#2B1E16] truncate leading-none">
              {isOnline ? `Butter Team (${leftTeamPlayers.length})` : `${user.name} (P1)`}
            </div>
            <div className="text-[11px] font-nunito font-extrabold text-[#6D4C41] truncate">
              {isOnline
                ? leftTeamPlayers.map((p) => p.name).join(', ') || 'Waiting...'
                : 'W / S or Mouse'}
            </div>
          </div>
        </div>

        {/* Center Crisp White Score Capsule */}
        <div className="flex items-center gap-3 sm:gap-4 bg-white px-5 py-1 rounded-2xl comic-border comic-shadow-sm shrink-0">
          <span className="font-chewy text-2xl sm:text-3xl text-[#2B1E16] tabular-nums">{leftScore}</span>
          <span className="font-chewy text-lg text-[#DE3C4B]">VS</span>
          <span className="font-chewy text-2xl sm:text-3xl text-[#DE3C4B] tabular-nums">{rightScore}</span>
        </div>

        {/* Right Team */}
        <div className="flex items-center gap-2.5 text-right min-w-0">
          <div className="min-w-0">
            <div className="font-chewy text-base sm:text-lg text-[#2B1E16] truncate leading-none">
              {isOnline
                ? `Crimson Team (${rightTeamPlayers.length || 'Open'})`
                : gameMode === 'ai'
                ? 'Coop Sparring'
                : 'Player 2'}
            </div>
            <div className="text-[11px] font-nunito font-extrabold text-[#6D4C41] truncate">
              {isOnline
                ? rightTeamPlayers.map((p) => p.name).join(', ') || 'Practice Paddle'
                : gameMode === 'ai'
                ? 'Solo Practice'
                : '↑ / ↓ Keys'}
            </div>
          </div>
          <ChickenAvatar
            feathers={rightTeamPlayers[0]?.feathers || 'ginger'}
            accessory={rightTeamPlayers[0]?.accessory || 'crown'}
            size="sm"
          />
        </div>
      </div>

      {/* Main Barnyard Comic Pong Court */}
      <div className="flex-1 relative flex items-center justify-center min-h-[250px] overflow-hidden">
        <div
          data-testid="pong-court"
          onPointerMove={handleCourtPointerMove}
          className="relative w-full h-full max-w-[700px] max-h-[420px] aspect-[700/420] rounded-3xl comic-border-thick comic-shadow-lg overflow-hidden touch-none"
          style={{
            backgroundColor: courtBg,
            backgroundImage: 'radial-gradient(#EBD9BD 1.5px, transparent 1.5px)',
            backgroundSize: '18px 18px',
          }}
        >
          {/* Sunny Barnyard Center Line & Circle */}
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 border-r-[3px] border-dashed border-[#DE3C4B]/40 pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-[3px] border-dashed border-[#FFCE54] pointer-events-none flex items-center justify-center">
            <span className="text-xs font-chewy text-[#8D7B68]/40 tracking-widest">BAWK</span>
          </div>

          {/* Left Team Paddles */}
          {isOnline && onlineRoom ? (
            leftTeamPlayers.map((lp, idx) => (
              <div
                key={lp.id}
                className="absolute rounded-xl bg-[#FFCE54] comic-border comic-shadow-sm flex items-center justify-center text-xs transition-transform"
                style={{
                  left: `${((28 + (idx % 4) * 10) / COURT_WIDTH) * 100}%`,
                  top: `${((lp.id === user.id ? p1Y : lp.paddleY) / COURT_HEIGHT) * 100}%`,
                  width: `${(PADDLE_WIDTH / COURT_WIDTH) * 100}%`,
                  height: `${(PADDLE_HEIGHT / COURT_HEIGHT) * 100}%`,
                }}
                title={lp.name}
              >
                🐔
              </div>
            ))
          ) : (
            <div
              className="absolute rounded-xl bg-[#FFCE54] comic-border comic-shadow-sm flex items-center justify-center text-xs"
              style={{
                left: `${(28 / COURT_WIDTH) * 100}%`,
                top: `${(p1Y / COURT_HEIGHT) * 100}%`,
                width: `${(PADDLE_WIDTH / COURT_WIDTH) * 100}%`,
                height: `${(PADDLE_HEIGHT / COURT_HEIGHT) * 100}%`,
              }}
            >
              🐔
            </div>
          )}

          {/* Right Team Paddles */}
          {isOnline && onlineRoom ? (
            rightTeamPlayers.length > 0 ? (
              rightTeamPlayers.map((rp, idx) => (
                <div
                  key={rp.id}
                  className="absolute rounded-xl bg-[#DE3C4B] comic-border comic-shadow-sm flex items-center justify-center text-xs text-white transition-transform"
                  style={{
                    left: `${((COURT_WIDTH - 28 - PADDLE_WIDTH - (idx % 4) * 10) / COURT_WIDTH) * 100}%`,
                    top: `${((rp.id === user.id ? p1Y : rp.paddleY) / COURT_HEIGHT) * 100}%`,
                    width: `${(PADDLE_WIDTH / COURT_WIDTH) * 100}%`,
                    height: `${(PADDLE_HEIGHT / COURT_HEIGHT) * 100}%`,
                  }}
                  title={rp.name}
                >
                  🐥
                </div>
              ))
            ) : (
              <div
                className="absolute rounded-xl bg-[#DE3C4B] comic-border comic-shadow-sm flex items-center justify-center text-xs text-white"
                style={{
                  left: `${((COURT_WIDTH - 28 - PADDLE_WIDTH) / COURT_WIDTH) * 100}%`,
                  top: `${(Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, displayBallY - PADDLE_HEIGHT / 2)) / COURT_HEIGHT) * 100}%`,
                  width: `${(PADDLE_WIDTH / COURT_WIDTH) * 100}%`,
                  height: `${(PADDLE_HEIGHT / COURT_HEIGHT) * 100}%`,
                }}
              >
                🤖
              </div>
            )
          ) : (
            <div
              className="absolute rounded-xl bg-[#DE3C4B] comic-border comic-shadow-sm flex items-center justify-center text-xs text-white"
              style={{
                left: `${((COURT_WIDTH - 28 - PADDLE_WIDTH) / COURT_WIDTH) * 100}%`,
                top: `${(p2Y / COURT_HEIGHT) * 100}%`,
                width: `${(PADDLE_WIDTH / COURT_WIDTH) * 100}%`,
                height: `${(PADDLE_HEIGHT / COURT_HEIGHT) * 100}%`,
              }}
            >
              {gameMode === 'ai' ? '🤖' : '🐥'}
            </div>
          )}

          {/* Bouncing Egg Ball */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none text-lg sm:text-xl drop-shadow"
            style={{
              left: `${(displayBallX / COURT_WIDTH) * 100}%`,
              top: `${(displayBallY / COURT_HEIGHT) * 100}%`,
            }}
          >
            {ballIcon}
          </div>

          {/* Local Start Overlay */}
          {!isOnline && !isPlaying && !winner && (
            <div className="absolute inset-0 bg-[#FDF8EB]/90 flex flex-col items-center justify-center p-6 text-center">
              <div className="bg-white rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-sm">
                <div className="text-4xl mb-1">{gameIcon}</div>
                <h3 className="font-chewy text-3xl text-[#2B1E16] mb-1">{gameTitle}!</h3>
                <p className="font-nunito font-bold text-xs sm:text-sm text-[#7A675B] mb-4">
                  Score 5 points to win! Move your paddle with W/S, arrow keys, or touch/mouse.
                </p>
                <button
                  type="button"
                  onClick={resetLocalGame}
                  className="comic-btn w-full py-3 rounded-2xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border comic-shadow font-chewy text-xl cursor-pointer flex items-center justify-center gap-2"
                >
                  <Play className="w-5 h-5 fill-current" /> Serve the Egg!
                </button>
              </div>
            </div>
          )}

          {/* Local Winner Overlay */}
          {!isOnline && winner && (
            <div className="absolute inset-0 bg-[#FDF8EB]/92 flex flex-col items-center justify-center p-6 text-center">
              <div className="bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-6 max-w-md">
                <Trophy className="w-12 h-12 text-[#FFCE54] mx-auto mb-2" />
                <h3 className="font-chewy text-3xl text-[#2B1E16]">
                  {winner === 'player1' ? `${user.name} Wins!` : 'Opponent Wins!'}
                </h3>
                <p className="font-nunito font-bold text-xs sm:text-sm text-[#7A675B] mt-1 mb-4">
                  {winner === 'player1' ? '+10 Golden Eggs laid!' : 'Great clucking match!'}
                </p>
                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={resetLocalGame}
                    className="comic-btn flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#2ECC71] hover:bg-[#27AE60] text-white comic-border font-chewy text-base cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Play Again
                  </button>
                  {onPostChallenge && (
                    <button
                      type="button"
                      onClick={() => {
                        onPostChallenge('Chicken Pong 2P / 24P');
                        setChallengeSent(true);
                        setTimeout(() => setChallengeSent(false), 3000);
                      }}
                      className="comic-btn px-4 py-2.5 rounded-2xl bg-[#FFCE54] hover:bg-[#FFC024] text-[#2B1E16] comic-border font-chewy text-base cursor-pointer"
                    >
                      {challengeSent ? 'Posted in Chat!' : 'Start Online in Chat'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Row */}
      <div className="flex items-center justify-between pt-3 gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => nudgePaddle('p1', -32)}
            className="comic-btn px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm text-xs font-nunito font-black cursor-pointer"
          >
            ⬆ Move Up
          </button>
          <button
            type="button"
            onPointerDown={() => nudgePaddle('p1', 32)}
            className="comic-btn px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFF3D6] text-[#2B1E16] comic-border comic-shadow-sm text-xs font-nunito font-black cursor-pointer"
          >
            ⬇ Move Down
          </button>
        </div>

        {!isOnline && onPostChallenge && (
          <button
            type="button"
            onClick={() => {
              onPostChallenge('Chicken Pong 2P / 24P');
              setChallengeSent(true);
              setTimeout(() => setChallengeSent(false), 3000);
            }}
            className="comic-btn px-4 py-2 rounded-xl bg-[#DE3C4B] hover:bg-[#C92A39] text-white comic-border comic-shadow-sm font-chewy text-sm cursor-pointer"
          >
            {challengeSent ? 'Online Lobby Sent to Chat! 🚀' : '📢 Start Online Game in Chat'}
          </button>
        )}

        {!isOnline && gameMode === '2player' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => nudgePaddle('p2', -32)}
              className="comic-btn px-3 py-2 rounded-xl bg-[#FFF3D6] text-[#2B1E16] comic-border text-xs font-nunito font-black cursor-pointer"
            >
              P2 ⬆
            </button>
            <button
              type="button"
              onPointerDown={() => nudgePaddle('p2', 32)}
              className="comic-btn px-3 py-2 rounded-xl bg-[#FFF3D6] text-[#2B1E16] comic-border text-xs font-nunito font-black cursor-pointer"
            >
              P2 ⬇
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
