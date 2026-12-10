export type FeatherColor = 'butter' | 'snow' | 'ginger' | 'cocoa' | 'slate' | 'blush';

export type Accessory = 'none' | 'crown' | 'shades' | 'bow' | 'party' | 'flower';

export interface FeatherOption {
  id: FeatherColor;
  label: string;
  bgHex: string;
  borderHex: string;
  featherDesc: string;
}

export interface AccessoryOption {
  id: Accessory;
  label: string;
}

export interface ChickenProfile {
  id: string;
  name: string;
  feathers: FeatherColor;
  accessory: Accessory;
  isUser?: boolean;
  isOnline?: boolean;
  eggs: number;
  lastActive: number;
}

import type { FileSecurityReport } from './utils/fileSecurity';

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl: string;
  uploadedAt: number;
  securityReport?: FileSecurityReport;
}

export type SoundBurstType = 'BAWK!' | 'CLUCK' | 'HONK' | 'PECK PECK' | 'EGGCELLENT' | 'COOP DOWN';

export interface VoiceParticipant {
  id: string;
  name: string;
  feathers: FeatherColor;
  accessory: Accessory;
  isMuted: boolean;
  isSpeaking: boolean;
}

export type OnlineGameMode =
  | 'pong'
  | 'reaction_duel'
  | 'egg_drop'
  | 'speed_peck'
  | 'flock_trivia'
  | 'target_shoot'
  | 'word_scramble'
  | 'math_blitz'
  | 'red_light';

export interface OnlineGamePlayer {
  id: string;
  name: string;
  feathers: FeatherColor;
  accessory: Accessory;
  score: number;
  team: 'left' | 'right';
  paddleY: number; // 0 to 340 in court coords
  ready: boolean;
  lastActionAt: number;
}

export interface OnlineGameRoom {
  roomId: string;
  gameId: string;
  gameTitle: string;
  gameIcon: string;
  mode: OnlineGameMode;
  hostId: string;
  hostName: string;
  maxPlayers: number; // 2 up to 24
  status: 'waiting' | 'playing' | 'finished';
  players: OnlineGamePlayer[];
  createdAt: number;
  startedAt?: number;
  winnerText?: string;
  // Pong server-authoritative ball & team scores
  pong?: {
    ballX: number;
    ballY: number;
    vx: number;
    vy: number;
    leftScore: number;
    rightScore: number;
    targetScore: number;
  };
  // Shared round data for 24-player games
  roundState?: {
    round: number;
    maxRounds: number;
    wormVisible?: boolean;
    wormAppearedAt?: number;
    roundWinnerName?: string;
    timeRemainingSec?: number;
    questionIndex?: number;
    questionText?: string;
    options?: string[];
    correctIndex?: number;
    promptHint?: string;
    lightColor?: 'green' | 'red';
  };
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderFeathers: FeatherColor;
  senderAccessory: Accessory;
  isUser: boolean;
  timestamp: string;
  type: 'text' | 'sound_burst' | 'file' | 'system' | 'voice_invite' | 'game_invite';
  content: string;
  soundBurstStyle?: SoundBurstType;
  file?: UploadedFile;
  reactions?: Record<string, string[]>;
  gameId?: string;
  gameTitle?: string;
  roomId?: string;
  maxPlayers?: number;
  voiceSessionId?: string;
  voiceStatus?: 'active' | 'ended';
  voiceStartedAt?: number;
  voiceEndedAt?: number;
  voiceDurationMs?: number;
}
