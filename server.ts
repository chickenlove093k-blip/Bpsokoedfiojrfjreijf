import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { loadPersistedCoopState, savePersistedCoopState } from './src/utils/serverPersistence';
import { toggleMessageReaction } from './src/utils/coopLogic';
import type {
  OnlineGameMode,
  ChickenProfile,
  VoiceParticipant,
  OnlineGamePlayer,
  OnlineGameRoom,
  ChatMessage,
} from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE_PATH = path.join(__dirname, 'data', 'coop-state.json');

const TRIVIA_QUESTIONS = [
  {
    q: 'How many eggs can a champion Barnyard Hen lay in a busy year?',
    options: ['Around 50', 'Around 300', 'Exactly 12', 'Over 5,000'],
    correct: 1,
  },
  {
    q: 'What is the red fleshy crest on top of a chicken head called?',
    options: ['A feather crown', 'A comb', 'A beak hat', 'A clucker'],
    correct: 1,
  },
  {
    q: 'Which snack is the favorite Bawk Club party treat?',
    options: ['Sweet Corn Kernels', 'Ice Cubes', 'Gravel', 'Seaweed'],
    correct: 0,
  },
  {
    q: 'How many players can join an online Bawk Club party game?',
    options: ['Only 1', 'Max 2', 'Up to 24 Chickens!', 'Max 5'],
    correct: 2,
  },
  {
    q: 'What sound do chickens make when they are super excited in the coop?',
    options: ['MEOW!', 'BAWK!', 'MOO!', 'RIBBIT!'],
    correct: 1,
  },
];

const WORD_SCRAMBLE_ROUNDS = [
  { q: 'Unscramble: O - R - O - T - S - E - R', hint: 'Morning barnyard alarm bird!', options: ['ROOSTER', 'TOASTER', 'LOBSTER', 'MONSTER'], correct: 0 },
  { q: 'Unscramble: E - F - A - T - H - E - R', hint: 'Soft colorful chicken coat!', options: ['WEATHER', 'LEATHER', 'FEATHER', 'HEATHER'], correct: 2 },
  { q: 'Unscramble: P - O - P - C - R - N - O', hint: 'Salty corn snack!', options: ['POPCORN', 'ACORN', 'UNICORN', 'HORN'], correct: 0 },
  { q: 'Unscramble: C - H - I - C - K - N - E', hint: 'Every member of Bawk Club!', options: ['KITCHEN', 'CHICKEN', 'THICKEN', 'PICKLE'], correct: 1 },
  { q: 'Unscramble: S - U - N - R - I - E - S', hint: 'Early dawn in the coop!', options: ['SURPRISE', 'SUNRISE', 'EXERCISE', 'CROWN'], correct: 1 },
];

const MATH_BLITZ_ROUNDS = [
  { q: '9 + 8 = ?', hint: 'Speed Math Blitz!', options: ['16', '17', '18', '19'], correct: 1 },
  { q: '6 × 7 = ?', hint: 'Speed Math Blitz!', options: ['36', '42', '48', '49'], correct: 1 },
  { q: '25 - 9 = ?', hint: 'Speed Math Blitz!', options: ['14', '15', '16', '17'], correct: 2 },
  { q: '12 × 3 = ?', hint: 'Speed Math Blitz!', options: ['33', '36', '39', '30'], correct: 1 },
  { q: '15 + 19 = ?', hint: 'Speed Math Blitz!', options: ['32', '33', '34', '35'], correct: 2 },
];

const UPLOADS_DIR = path.join(__dirname, 'data', 'uploads');

// Authoritative Server State (NO fake robots! Loaded durably from disk)
const initialPersisted = loadPersistedCoopState(DATA_FILE_PATH);
const connectedSockets = new Map<WebSocket, string>(); // ws -> chickenId
const userSockets = new Map<string, Set<WebSocket>>(); // chickenId -> sockets
const flockMap = new Map<string, ChickenProfile>();
const persistedEggsMap: Record<string, number> = { ...initialPersisted.flockEggs };
const knownMemberIds = new Set<string>(initialPersisted.knownMemberIds || []);
const voiceMap = new Map<string, VoiceParticipant>();
let activeVoiceSession: {
  sessionId: string;
  hostId: string;
  hostName: string;
  startedAt: number;
  inviteMessageId: string;
} | null = null;
const chatHistory: ChatMessage[] = initialPersisted.messages;
for (const m of chatHistory) {
  if (m.senderId) knownMemberIds.add(m.senderId);
}
const gameRooms = new Map<string, OnlineGameRoom>();
const wormTimers = new Map<string, NodeJS.Timeout>();
const countdownTimers = new Map<string, NodeJS.Timeout>();
let stateDirty = false;

function markDirtyAndSyncEggs() {
  for (const [id, profile] of flockMap.entries()) {
    persistedEggsMap[id] = profile.eggs || 0;
  }
  stateDirty = true;
}

function flushPersistedStateNow() {
  if (!stateDirty) return;
  markDirtyAndSyncEggs();
  const ok = savePersistedCoopState(DATA_FILE_PATH, {
    messages: chatHistory,
    flockEggs: persistedEggsMap,
    knownMemberIds: Array.from(knownMemberIds),
    savedAt: Date.now(),
  });
  if (ok) {
    stateDirty = false;
  }
}

// 1-Second Durable Auto-Save
setInterval(flushPersistedStateNow, 1000);

process.on('SIGINT', () => {
  stateDirty = true;
  flushPersistedStateNow();
  process.exit(0);
});
process.on('SIGTERM', () => {
  stateDirty = true;
  flushPersistedStateNow();
  process.exit(0);
});

function broadcastAll(payload: unknown) {
  const raw = JSON.stringify(payload);
  for (const client of connectedSockets.keys()) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(raw);
    }
  }
}

function sendToUser(chickenId: string, payload: unknown) {
  const sockets = userSockets.get(chickenId);
  if (!sockets) return;
  const raw = JSON.stringify(payload);
  for (const sock of sockets) {
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(raw);
    }
  }
}

function pushChatMessage(msg: ChatMessage) {
  if (chatHistory.some((m) => m.id === msg.id)) return;
  chatHistory.push(msg);
  if (chatHistory.length > 500) {
    chatHistory.splice(0, chatHistory.length - 500);
  }
  markDirtyAndSyncEggs();
  broadcastAll({ type: 'chat:message', message: msg });
}

function syncFlock() {
  broadcastAll({
    type: 'flock:sync',
    flock: Array.from(flockMap.values()),
  });
}

function syncVoice() {
  broadcastAll({
    type: 'voice:sync',
    participants: Array.from(voiceMap.values()),
  });
}

function endActiveVoiceSessionIfEmpty() {
  if (!activeVoiceSession || voiceMap.size > 0) return;

  const endedAt = Date.now();
  const durationMs = Math.max(0, endedAt - activeVoiceSession.startedAt);
  const targetId = activeVoiceSession.inviteMessageId;
  activeVoiceSession = null;

  const inviteMsg = chatHistory.find((m) => m.id === targetId);
  if (inviteMsg) {
    inviteMsg.voiceStatus = 'ended';
    inviteMsg.voiceEndedAt = endedAt;
    inviteMsg.voiceDurationMs = durationMs;
    inviteMsg.content = `${inviteMsg.senderName}'s Voice Chat ended`;
    markDirtyAndSyncEggs();
    broadcastAll({ type: 'chat:update', message: inviteMsg });
  }
}

function syncRooms() {
  // Prune finished rooms older than 10 minutes
  const now = Date.now();
  for (const [id, room] of gameRooms.entries()) {
    if (room.status === 'finished' && now - room.createdAt > 10 * 60 * 1000) {
      gameRooms.delete(id);
    }
  }
  broadcastAll({
    type: 'games:sync',
    rooms: Array.from(gameRooms.values()),
  });
}

function syncRoom(room: OnlineGameRoom) {
  broadcastAll({
    type: 'game:sync',
    room,
  });
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function clearRoomTimers(roomId: string) {
  const wt = wormTimers.get(roomId);
  if (wt) {
    clearTimeout(wt);
    wormTimers.delete(roomId);
  }
  const ct = countdownTimers.get(roomId);
  if (ct) {
    clearInterval(ct);
    countdownTimers.delete(roomId);
  }
}

function scheduleNextWorm(room: OnlineGameRoom) {
  clearRoomTimers(room.roomId);
  if (room.status !== 'playing' || room.mode !== 'reaction_duel') return;

  const delay = 1400 + Math.floor(Math.random() * 2200);
  const timer = setTimeout(() => {
    const active = gameRooms.get(room.roomId);
    if (!active || active.status !== 'playing') return;
    active.roundState = {
      ...(active.roundState || { round: 1, maxRounds: 5 }),
      wormVisible: true,
      wormAppearedAt: Date.now(),
      roundWinnerName: undefined,
    };
    syncRoom(active);
  }, delay);

  wormTimers.set(room.roomId, timer);
}

function getQuizRoundData(mode: OnlineGameMode, roundIdx: number) {
  if (mode === 'word_scramble') {
    const item = WORD_SCRAMBLE_ROUNDS[roundIdx % WORD_SCRAMBLE_ROUNDS.length];
    return { q: item.q, options: item.options, correct: item.correct, hint: item.hint };
  }
  if (mode === 'math_blitz') {
    const item = MATH_BLITZ_ROUNDS[roundIdx % MATH_BLITZ_ROUNDS.length];
    return { q: item.q, options: item.options, correct: item.correct, hint: item.hint };
  }
  const item = TRIVIA_QUESTIONS[roundIdx % TRIVIA_QUESTIONS.length];
  return { q: item.q, options: item.options, correct: item.correct, hint: undefined };
}

function startTimedRoundLoop(room: OnlineGameRoom) {
  clearRoomTimers(room.roomId);
  const interval = setInterval(() => {
    const active = gameRooms.get(room.roomId);
    if (!active || active.status !== 'playing') {
      clearRoomTimers(room.roomId);
      return;
    }

    if (!active.roundState) return;

    const remaining = (active.roundState.timeRemainingSec ?? 20) - 1;
    if (remaining <= 0) {
      if (
        active.mode === 'flock_trivia' ||
        active.mode === 'word_scramble' ||
        active.mode === 'math_blitz'
      ) {
        const nextRound = (active.roundState.round || 1) + 1;
        if (nextRound > (active.roundState.maxRounds || 5)) {
          finishRoom(active);
          return;
        }
        const qItem = getQuizRoundData(active.mode, nextRound - 1);
        active.roundState = {
          round: nextRound,
          maxRounds: 5,
          timeRemainingSec: 12,
          questionIndex: nextRound - 1,
          questionText: qItem.q,
          options: qItem.options,
          correctIndex: qItem.correct,
          promptHint: qItem.hint,
        };
        syncRoom(active);
      } else {
        finishRoom(active);
      }
      return;
    }

    active.roundState.timeRemainingSec = remaining;
    if (active.mode === 'red_light' && remaining % 3 === 0) {
      active.roundState.lightColor = active.roundState.lightColor === 'green' ? 'red' : 'green';
    }
    syncRoom(active);
  }, 1000);

  countdownTimers.set(room.roomId, interval);
}

function finishRoom(room: OnlineGameRoom) {
  clearRoomTimers(room.roomId);
  room.status = 'finished';

  if (room.mode === 'pong' && room.pong) {
    const leftWon = room.pong.leftScore >= room.pong.rightScore;
    const winningPlayers = room.players.filter((p) => p.team === (leftWon ? 'left' : 'right'));
    const winnerNames = winningPlayers.map((p) => p.name).join(', ') || (leftWon ? 'Butter Team' : 'Crimson Team');
    room.winnerText = `${leftWon ? 'Butter Team' : 'Crimson Team'} Wins! (${winnerNames})`;

    for (const p of winningPlayers) {
      const profile = flockMap.get(p.id);
      if (profile) {
        profile.eggs = (profile.eggs || 0) + 10;
      }
    }
  } else {
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const top = sorted[0];
    room.winnerText = top ? `${top.name} Wins with ${top.score} pts!` : 'Match Finished!';
    if (top) {
      const profile = flockMap.get(top.id);
      if (profile) {
        profile.eggs = (profile.eggs || 0) + 12;
      }
    }
  }

  syncFlock();
  syncRoom(room);
  syncRooms();

  // Announce result in Coop Chat
  pushChatMessage({
    id: `sys_game_win_${room.roomId}_${Date.now()}`,
    senderId: room.hostId,
    senderName: room.hostName,
    senderFeathers: 'butter',
    senderAccessory: 'crown',
    isUser: false,
    timestamp: formatNowTime(),
    type: 'system',
    content: `${room.gameIcon} ${room.gameTitle} finished! 🏆 ${room.winnerText}`,
  });
}

// 30 FPS Server-Authoritative Pong Physics Loop
const COURT_WIDTH = 700;
const COURT_HEIGHT = 420;
const PADDLE_WIDTH = 14;
const PADDLE_HEIGHT = 80;
const BALL_SIZE = 16;

function resetPongBall(room: OnlineGameRoom, serveRight: boolean) {
  if (!room.pong) return;
  const angle = (Math.random() * 0.65 - 0.325) * Math.PI;
  const speed = 6.2;
  room.pong.ballX = COURT_WIDTH / 2;
  room.pong.ballY = COURT_HEIGHT / 2;
  room.pong.vx = (serveRight ? 1 : -1) * speed * Math.cos(angle);
  room.pong.vy = speed * Math.sin(angle);
}

setInterval(() => {
  for (const room of gameRooms.values()) {
    if (room.status !== 'playing' || room.mode !== 'pong' || !room.pong) continue;

    const p = room.pong;
    p.ballX += p.vx;
    p.ballY += p.vy;

    // Top & bottom wall bounce
    if (p.ballY <= BALL_SIZE / 2) {
      p.ballY = BALL_SIZE / 2;
      p.vy = Math.abs(p.vy);
    } else if (p.ballY >= COURT_HEIGHT - BALL_SIZE / 2) {
      p.ballY = COURT_HEIGHT - BALL_SIZE / 2;
      p.vy = -Math.abs(p.vy);
    }

    // Left paddles (supports up to 12 teammates staggered cleanly!)
    const leftPlayers = room.players.filter((pl) => pl.team === 'left');
    const rightPlayers = room.players.filter((pl) => pl.team === 'right');

    let rightHit = false;
    if (p.vx < 0) {
      for (let idx = 0; idx < leftPlayers.length; idx++) {
        const lp = leftPlayers[idx];
        const pxLeft = 28 + (idx % 4) * 10;
        const pxRight = pxLeft + PADDLE_WIDTH;
        if (
          p.ballX - BALL_SIZE / 2 <= pxRight &&
          p.ballX + BALL_SIZE / 2 >= pxLeft &&
          p.ballY >= lp.paddleY - 6 &&
          p.ballY <= lp.paddleY + PADDLE_HEIGHT + 6
        ) {
          p.vx = Math.min(12.5, Math.abs(p.vx) * 1.05);
          const offset = (p.ballY - (lp.paddleY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
          p.vy = offset * 6.5;
          p.ballX = pxRight + BALL_SIZE / 2;
          lp.score += 1;
          break;
        }
      }
    }

    if (rightPlayers.length > 0 && p.vx > 0) {
      for (let idx = 0; idx < rightPlayers.length; idx++) {
        const rp = rightPlayers[idx];
        const pxRight = COURT_WIDTH - 28 - (idx % 4) * 10;
        const pxLeft = pxRight - PADDLE_WIDTH;
        if (
          p.ballX + BALL_SIZE / 2 >= pxLeft &&
          p.ballX - BALL_SIZE / 2 <= pxRight &&
          p.ballY >= rp.paddleY - 6 &&
          p.ballY <= rp.paddleY + PADDLE_HEIGHT + 6
        ) {
          p.vx = -Math.min(12.5, Math.abs(p.vx) * 1.05);
          const offset = (p.ballY - (rp.paddleY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
          p.vy = offset * 6.5;
          p.ballX = pxLeft - BALL_SIZE / 2;
          rp.score += 1;
          break;
        }
      }
    }

    // Scoring
    if (p.ballX < 0) {
      p.rightScore += 1;
      if (p.rightScore >= p.targetScore) {
        finishRoom(room);
      } else {
        resetPongBall(room, false);
        syncRoom(room);
      }
    } else if (p.ballX > COURT_WIDTH) {
      p.leftScore += 1;
      if (p.leftScore >= p.targetScore) {
        finishRoom(room);
      } else {
        resetPongBall(room, true);
        syncRoom(room);
      }
    } else {
      syncRoom(room);
    }
  }
}, 33);

// Auto-logout sweep: remove closed-tab disconnected users quickly after 10 seconds offline
setInterval(() => {
  const now = Date.now();
  let removedAny = false;
  for (const [id, member] of flockMap.entries()) {
    const activeSockets = userSockets.get(id);
    if ((!activeSockets || activeSockets.size === 0) && now - member.lastActive > 10_000) {
      flockMap.delete(id);
      voiceMap.delete(id);
      removedAny = true;
    }
  }
  if (removedAny) {
    endActiveVoiceSessionIfEmpty();
    syncFlock();
    syncVoice();
  }
}, 5_000);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlineChickens: flockMap.size,
      activeRooms: gameRooms.size,
    });
  });

  const uploadedMetaMap = new Map<string, { name: string; mimeType: string; diskPath: string }>();
  const MIME_BY_EXT: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    mp4: 'video/mp4',
    webm: 'video/webm',
    pdf: 'application/pdf',
    txt: 'text/plain; charset=utf-8',
    json: 'application/json',
    zip: 'application/zip',
  };

  app.post(
    '/api/upload',
    express.raw({ type: '*/*', limit: '50mb' }),
    (req, res) => {
      try {
        const rawName = typeof req.query.name === 'string' ? req.query.name : 'club_file';
        const safeName = path.basename(rawName).replace(/[^a-zA-Z0-9._ -]/g, '_') || 'club_file';
        const ext = safeName.split('.').pop()?.toLowerCase() || '';
        const headerMime = typeof req.headers['content-type'] === 'string' ? req.headers['content-type'] : '';
        const mimeType =
          headerMime && headerMime !== 'application/octet-stream'
            ? headerMime
            : MIME_BY_EXT[ext] || 'application/octet-stream';
        const bodyBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body || '');
        if (bodyBuf.length === 0) {
          res.status(400).json({ ok: false, error: 'Empty file upload' });
          return;
        }
        const isSandbox = req.query.sandbox === '1';
        const targetDir = isSandbox ? path.join('/tmp', 'bawk_sandbox_uploads') : UPLOADS_DIR;
        const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        const diskPath = path.join(targetDir, `${fileId}_${safeName}`);
        fs.writeFileSync(diskPath, bodyBuf);
        uploadedMetaMap.set(fileId, { name: safeName, mimeType, diskPath });
        res.json({
          ok: true,
          id: fileId,
          name: safeName,
          size: bodyBuf.length,
          type: mimeType,
          url: `/api/files/${fileId}/${encodeURIComponent(safeName)}`,
        });
      } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ ok: false, error: 'Failed to store uploaded file' });
      }
    }
  );

  app.get('/api/files/:id/:name?', (req, res) => {
    const fileId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!fileId) {
      res.status(404).end();
      return;
    }
    let meta = uploadedMetaMap.get(fileId);
    if (!meta) {
      for (const dir of [UPLOADS_DIR, path.join('/tmp', 'bawk_sandbox_uploads')]) {
        if (!fs.existsSync(dir)) continue;
        const match = fs.readdirSync(dir).find((f) => f.startsWith(`${fileId}_`));
        if (match) {
          const name = match.slice(fileId.length + 1);
          const ext = name.split('.').pop()?.toLowerCase() || '';
          meta = {
            name,
            mimeType: MIME_BY_EXT[ext] || 'application/octet-stream',
            diskPath: path.join(dir, match),
          };
          break;
        }
      }
    }
    if (!meta || !fs.existsSync(meta.diskPath)) {
      res.status(404).json({ ok: false, error: 'File not found' });
      return;
    }
    res.setHeader('Content-Type', meta.mimeType);
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${meta.name}"`);
    }
    res.sendFile(meta.diskPath);
  });

  wss.on('connection', (ws: WebSocket, req) => {
    // Isolated ephemeral sandbox mode for automated verification — never touches live club coop or disk!
    if (req?.url?.includes('sandbox=1')) {
      const sbFlock = new Map<string, ChickenProfile>();
      const sbMessages: ChatMessage[] = [];
      const sbVoice = new Map<string, VoiceParticipant>();
      let sbVoiceSession: { inviteMessageId: string; startedAt: number } | null = null;
      let sbChickenId: string | null = null;

      ws.send(
        JSON.stringify({
          type: 'init',
          flock: [],
          messages: [],
          voiceParticipants: [],
          rooms: [],
        })
      );

      ws.on('message', (rawBuf: Buffer) => {
        let data: any;
        try {
          data = JSON.parse(rawBuf.toString('utf-8'));
        } catch {
          return;
        }
        if (!data || typeof data.type !== 'string') return;
        const send = (payload: unknown) => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
        };

        switch (data.type) {
          case 'coop:join': {
            const profile: ChickenProfile = data.profile;
            if (!profile?.id) return;
            sbChickenId = profile.id;
            const first = !sbFlock.has(profile.id);
            sbFlock.set(profile.id, { ...profile, isOnline: true, lastActive: Date.now() });
            send({ type: 'flock:sync', flock: Array.from(sbFlock.values()) });
            if (first) {
              const sysMsg: ChatMessage = {
                id: `sys_join_${profile.id}_${Date.now()}`,
                senderId: profile.id,
                senderName: profile.name,
                senderFeathers: profile.feathers,
                senderAccessory: profile.accessory,
                isUser: false,
                timestamp: formatNowTime(),
                type: 'system',
                content: `${profile.name} hatched into the coop`,
              };
              sbMessages.push(sysMsg);
              send({ type: 'chat:message', message: sysMsg });
            }
            break;
          }
          case 'coop:leave': {
            if (sbChickenId) sbFlock.delete(sbChickenId);
            send({ type: 'flock:sync', flock: Array.from(sbFlock.values()) });
            break;
          }
          case 'chat:send': {
            const msg: ChatMessage = data.message;
            if (!msg?.id) return;
            sbMessages.push(msg);
            send({ type: 'chat:message', message: msg });
            break;
          }
          case 'chat:react': {
            const target = sbMessages.find((m) => m.id === data.messageId);
            if (!target) return;
            target.reactions = toggleMessageReaction(target.reactions, String(data.emoji), String(data.chickenId));
            send({ type: 'chat:update', message: target });
            break;
          }
          case 'voice:join': {
            const p: VoiceParticipant = data.participant;
            if (!p?.id) return;
            sbVoice.set(p.id, p);
            if (!sbVoiceSession) {
              const startedAt = Date.now();
              const inviteMessageId = `voice_invite_sb_${startedAt}`;
              sbVoiceSession = { inviteMessageId, startedAt };
              const inv: ChatMessage = {
                id: inviteMessageId,
                senderId: p.id,
                senderName: p.name,
                senderFeathers: p.feathers,
                senderAccessory: p.accessory,
                isUser: false,
                timestamp: formatNowTime(),
                type: 'voice_invite',
                content: `${p.name} started a Voice Chat in the coop! Tap to join the cluck!`,
                voiceSessionId: inviteMessageId,
                voiceStatus: 'active',
                voiceStartedAt: startedAt,
              };
              sbMessages.push(inv);
              send({ type: 'chat:message', message: inv });
            }
            send({ type: 'voice:sync', participants: Array.from(sbVoice.values()) });
            break;
          }
          case 'voice:leave': {
            const id = data.id || sbChickenId;
            if (id) sbVoice.delete(id);
            if (sbVoiceSession && sbVoice.size === 0) {
              const target = sbMessages.find((m) => m.id === sbVoiceSession?.inviteMessageId);
              if (target) {
                target.voiceStatus = 'ended';
                target.voiceEndedAt = Date.now();
                target.voiceDurationMs = Math.max(0, Date.now() - sbVoiceSession.startedAt);
                send({ type: 'chat:update', message: target });
              }
              sbVoiceSession = null;
            }
            send({ type: 'voice:sync', participants: Array.from(sbVoice.values()) });
            break;
          }
        }
      });
      return;
    }

    // Send initial state immediately
    ws.send(
      JSON.stringify({
        type: 'init',
        flock: Array.from(flockMap.values()),
        messages: chatHistory,
        voiceParticipants: Array.from(voiceMap.values()),
        rooms: Array.from(gameRooms.values()),
      })
    );

    ws.on('message', (rawBuf: Buffer) => {
      let data: any;
      try {
        data = JSON.parse(rawBuf.toString('utf-8'));
      } catch {
        return;
      }

      if (!data || typeof data.type !== 'string') return;

      switch (data.type) {
        case 'coop:join': {
          const profile: ChickenProfile = data.profile;
          if (!profile || !profile.id) return;

          connectedSockets.set(ws, profile.id);
          if (!userSockets.has(profile.id)) {
            userSockets.set(profile.id, new Set());
          }
          userSockets.get(profile.id)!.add(ws);

          const isTrulyNewMember = !knownMemberIds.has(profile.id);
          knownMemberIds.add(profile.id);
          const restoredEggs = Math.max(profile.eggs || 0, persistedEggsMap[profile.id] || 0);
          flockMap.set(profile.id, {
            ...profile,
            eggs: restoredEggs,
            isOnline: true,
            lastActive: Date.now(),
          });
          markDirtyAndSyncEggs();
          syncFlock();

          if (isTrulyNewMember) {
            pushChatMessage({
              id: `sys_join_${profile.id}_${Date.now()}`,
              senderId: profile.id,
              senderName: profile.name,
              senderFeathers: profile.feathers,
              senderAccessory: profile.accessory,
              isUser: false,
              timestamp: formatNowTime(),
              type: 'system',
              content: `${profile.name} hatched into the coop`,
            });
          }
          break;
        }

        case 'coop:status': {
          const id = data.id || connectedSockets.get(ws);
          if (!id) return;
          const member = flockMap.get(id);
          if (member) {
            member.isOnline = Boolean(data.isOnline);
            member.lastActive = Date.now();
            syncFlock();
          }
          break;
        }

        case 'coop:leave': {
          const id = data.id || connectedSockets.get(ws);
          if (!id) return;
          flockMap.delete(id);
          knownMemberIds.delete(id);
          voiceMap.delete(id);
          markDirtyAndSyncEggs();
          endActiveVoiceSessionIfEmpty();
          syncFlock();
          syncVoice();
          break;
        }

        case 'chat:send': {
          const msg: ChatMessage = data.message;
          if (!msg || !msg.id) return;
          const sender = flockMap.get(msg.senderId);
          if (sender) {
            const gain = msg.type === 'file' ? 3 : msg.type === 'sound_burst' ? 1 : 2;
            sender.eggs = (sender.eggs || 0) + gain;
            markDirtyAndSyncEggs();
            syncFlock();
          }
          pushChatMessage(msg);
          break;
        }

        case 'chat:react': {
          const { messageId, emoji, chickenId } = data;
          if (!messageId || !emoji || !chickenId) return;
          const targetMsg = chatHistory.find((m) => m.id === messageId);
          if (!targetMsg) return;
          targetMsg.reactions = toggleMessageReaction(targetMsg.reactions, String(emoji), String(chickenId));
          markDirtyAndSyncEggs();
          broadcastAll({ type: 'chat:update', message: targetMsg });
          break;
        }

        case 'voice:join': {
          const participant: VoiceParticipant = data.participant;
          if (!participant || !participant.id) return;
          const shouldCreateSession = !activeVoiceSession;
          voiceMap.set(participant.id, participant);

          if (shouldCreateSession) {
            const sessionId = `voice_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            const inviteMessageId = `voice_invite_${sessionId}`;
            const startedAt = Date.now();
            activeVoiceSession = {
              sessionId,
              hostId: participant.id,
              hostName: participant.name,
              startedAt,
              inviteMessageId,
            };

            pushChatMessage({
              id: inviteMessageId,
              senderId: participant.id,
              senderName: participant.name,
              senderFeathers: participant.feathers,
              senderAccessory: participant.accessory,
              isUser: false,
              timestamp: formatNowTime(),
              type: 'voice_invite',
              content: `${participant.name} started a Voice Chat in the coop! Tap to join the cluck!`,
              voiceSessionId: sessionId,
              voiceStatus: 'active',
              voiceStartedAt: startedAt,
            });
          }

          syncVoice();
          break;
        }

        case 'voice:leave': {
          const id = data.id || connectedSockets.get(ws);
          if (!id) return;
          voiceMap.delete(id);
          endActiveVoiceSessionIfEmpty();
          syncVoice();
          break;
        }

        case 'voice:state': {
          const id = data.id || connectedSockets.get(ws);
          if (!id) return;
          const vp = voiceMap.get(id);
          if (vp) {
            vp.isMuted = Boolean(data.isMuted);
            vp.isSpeaking = Boolean(data.isSpeaking);
            syncVoice();
          }
          break;
        }

        case 'voice:signal': {
          if (data.toId) {
            sendToUser(data.toId, {
              type: 'voice:signal',
              fromId: data.fromId,
              signal: data.signal,
            });
          }
          break;
        }

        case 'game:create': {
          const host: ChickenProfile = data.host;
          if (!host || !host.id) return;
          const roomId = data.roomId || `room_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          const maxPlayers = Math.min(24, Math.max(2, Number(data.maxPlayers) || 24));
          const mode: OnlineGameMode = data.mode || 'pong';

          const hostPlayer: OnlineGamePlayer = {
            id: host.id,
            name: host.name,
            feathers: host.feathers,
            accessory: host.accessory,
            score: 0,
            team: 'left',
            paddleY: COURT_HEIGHT / 2 - PADDLE_HEIGHT / 2,
            ready: true,
            lastActionAt: Date.now(),
          };

          const room: OnlineGameRoom = {
            roomId,
            gameId: data.gameId || 'chicken_pong',
            gameTitle: data.gameTitle || 'Chicken Pong Online',
            gameIcon: data.gameIcon || '🏓',
            mode,
            hostId: host.id,
            hostName: host.name,
            maxPlayers,
            status: 'waiting',
            players: [hostPlayer],
            createdAt: Date.now(),
            pong:
              mode === 'pong'
                ? {
                    ballX: COURT_WIDTH / 2,
                    ballY: COURT_HEIGHT / 2,
                    vx: 7.5,
                    vy: 2.5,
                    leftScore: 0,
                    rightScore: 0,
                    targetScore: 5,
                  }
                : undefined,
            roundState:
              mode !== 'pong'
                ? (() => {
                    const isQuizMode =
                      mode === 'flock_trivia' || mode === 'word_scramble' || mode === 'math_blitz';
                    const q0 = getQuizRoundData(mode, 0);
                    return {
                      round: 1,
                      maxRounds: mode === 'reaction_duel' || isQuizMode ? 5 : 1,
                      timeRemainingSec: isQuizMode ? 12 : 25,
                      wormVisible: false,
                      lightColor: 'green' as const,
                      questionIndex: 0,
                      questionText: q0.q,
                      options: q0.options,
                      correctIndex: q0.correct,
                      promptHint: q0.hint,
                    };
                  })()
                : undefined,
          };

          gameRooms.set(roomId, room);
          syncRoom(room);
          syncRooms();

          // Post live Game Lobby Card directly into Coop Chat
          pushChatMessage({
            id: `game_invite_${roomId}`,
            senderId: host.id,
            senderName: host.name,
            senderFeathers: host.feathers,
            senderAccessory: host.accessory,
            isUser: false,
            timestamp: formatNowTime(),
            type: 'game_invite',
            content: `${host.name} started an online ${room.gameTitle} lobby (up to ${maxPlayers} players)!`,
            gameId: room.gameId,
            gameTitle: room.gameTitle,
            roomId: room.roomId,
            maxPlayers: room.maxPlayers,
          });
          break;
        }

        case 'game:join': {
          const room = gameRooms.get(data.roomId);
          const playerProfile: ChickenProfile = data.player;
          if (!room || !playerProfile || !playerProfile.id) return;

          const alreadyIn = room.players.some((p) => p.id === playerProfile.id);
          if (!alreadyIn) {
            if (room.players.length >= room.maxPlayers) {
              ws.send(JSON.stringify({ type: 'game:error', message: 'Room is full (max 24 chickens)!' }));
              return;
            }
            const leftCount = room.players.filter((p) => p.team === 'left').length;
            const rightCount = room.players.filter((p) => p.team === 'right').length;
            const assignedTeam: 'left' | 'right' = rightCount <= leftCount ? 'right' : 'left';

            room.players.push({
              id: playerProfile.id,
              name: playerProfile.name,
              feathers: playerProfile.feathers,
              accessory: playerProfile.accessory,
              score: 0,
              team: assignedTeam,
              paddleY: COURT_HEIGHT / 2 - PADDLE_HEIGHT / 2,
              ready: true,
              lastActionAt: Date.now(),
            });
          }

          syncRoom(room);
          syncRooms();
          break;
        }

        case 'game:leave': {
          const room = gameRooms.get(data.roomId);
          const playerId = data.playerId || connectedSockets.get(ws);
          if (!room || !playerId) return;
          room.players = room.players.filter((p) => p.id !== playerId);
          if (room.players.length === 0) {
            clearRoomTimers(room.roomId);
            gameRooms.delete(room.roomId);
          } else {
            if (room.hostId === playerId) {
              room.hostId = room.players[0].id;
              room.hostName = room.players[0].name;
            }
            syncRoom(room);
          }
          syncRooms();
          break;
        }

        case 'game:start': {
          const room = gameRooms.get(data.roomId);
          if (!room) return;
          room.status = 'playing';
          room.startedAt = Date.now();
          room.winnerText = undefined;
          for (const p of room.players) {
            p.score = 0;
          }
          if (room.mode === 'pong') {
            room.pong = {
              ballX: COURT_WIDTH / 2,
              ballY: COURT_HEIGHT / 2,
              vx: 7.5,
              vy: 2.5,
              leftScore: 0,
              rightScore: 0,
              targetScore: 5,
            };
          } else if (room.mode === 'reaction_duel') {
            room.roundState = {
              round: 1,
              maxRounds: 5,
              wormVisible: false,
            };
            scheduleNextWorm(room);
          } else {
            const isQuizMode =
              room.mode === 'flock_trivia' ||
              room.mode === 'word_scramble' ||
              room.mode === 'math_blitz';
            const q0 = getQuizRoundData(room.mode, 0);
            room.roundState = {
              round: 1,
              maxRounds: isQuizMode ? 5 : 1,
              timeRemainingSec: isQuizMode ? 12 : 25,
              lightColor: 'green',
              questionIndex: 0,
              questionText: q0.q,
              options: q0.options,
              correctIndex: q0.correct,
              promptHint: q0.hint,
            };
            startTimedRoundLoop(room);
          }
          syncRoom(room);
          syncRooms();
          break;
        }

        case 'game:paddle': {
          const room = gameRooms.get(data.roomId);
          const playerId = data.playerId || connectedSockets.get(ws);
          if (!room || !playerId) return;
          const player = room.players.find((p) => p.id === playerId);
          if (player && typeof data.paddleY === 'number') {
            player.paddleY = Math.max(0, Math.min(COURT_HEIGHT - PADDLE_HEIGHT, data.paddleY));
            player.lastActionAt = Date.now();
          }
          break;
        }

        case 'game:action': {
          const room = gameRooms.get(data.roomId);
          const playerId = data.playerId || connectedSockets.get(ws);
          if (!room || room.status !== 'playing' || !playerId) return;
          const player = room.players.find((p) => p.id === playerId);
          if (!player) return;

          if (room.mode === 'reaction_duel' && room.roundState) {
            if (room.roundState.wormVisible) {
              // First chicken to snatch the golden worm wins the round!
              player.score += 1;
              room.roundState.wormVisible = false;
              room.roundState.roundWinnerName = player.name;
              const nextRound = room.roundState.round + 1;
              if (nextRound > room.roundState.maxRounds) {
                finishRoom(room);
              } else {
                room.roundState.round = nextRound;
                syncRoom(room);
                scheduleNextWorm(room);
              }
            }
          } else if (
            room.mode === 'speed_peck' ||
            room.mode === 'egg_drop' ||
            room.mode === 'target_shoot' ||
            room.mode === 'red_light'
          ) {
            const delta = typeof data.points === 'number' ? data.points : 1;
            player.score = Math.max(0, player.score + delta);
            player.lastActionAt = Date.now();
            syncRoom(room);
          } else if (
            (room.mode === 'flock_trivia' ||
              room.mode === 'word_scramble' ||
              room.mode === 'math_blitz') &&
            room.roundState
          ) {
            if (data.answerIndex === room.roundState.correctIndex) {
              player.score += 10;
            }
            syncRoom(room);
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      const chickenId = connectedSockets.get(ws);
      connectedSockets.delete(ws);
      if (chickenId) {
        const set = userSockets.get(chickenId);
        if (set) {
          set.delete(ws);
          if (set.size === 0) {
            userSockets.delete(chickenId);
            const member = flockMap.get(chickenId);
            if (member) {
              member.isOnline = false;
              member.lastActive = Date.now();
            }
            voiceMap.delete(chickenId);
            endActiveVoiceSessionIfEmpty();
            syncFlock();
            syncVoice();
          }
        }
      }
    });
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Bawk Club online server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Bawk Club server:', err);
  process.exit(1);
});
