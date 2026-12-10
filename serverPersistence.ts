import fs from 'fs';
import path from 'path';
import type { ChatMessage } from '../types';

export interface PersistedCoopState {
  messages: ChatMessage[];
  flockEggs: Record<string, number>;
  knownMemberIds?: string[];
  savedAt: number;
}

export function loadPersistedCoopState(filePath: string): PersistedCoopState {
  try {
    if (!fs.existsSync(filePath)) {
      return { messages: [], flockEggs: {}, knownMemberIds: [], savedAt: 0 };
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) {
      return { messages: [], flockEggs: {}, knownMemberIds: [], savedAt: 0 };
    }
    const parsed = JSON.parse(raw);
    const messages = Array.isArray(parsed?.messages) ? parsed.messages.slice(-500) : [];
    const flockEggs =
      parsed?.flockEggs && typeof parsed.flockEggs === 'object' && !Array.isArray(parsed.flockEggs)
        ? parsed.flockEggs
        : {};
    const knownMemberIds = Array.isArray(parsed?.knownMemberIds) ? parsed.knownMemberIds : [];
    const savedAt = typeof parsed?.savedAt === 'number' ? parsed.savedAt : 0;
    return { messages, flockEggs, knownMemberIds, savedAt };
  } catch {
    return { messages: [], flockEggs: {}, knownMemberIds: [], savedAt: 0 };
  }
}

export function savePersistedCoopState(filePath: string, state: PersistedCoopState): boolean {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const payload: PersistedCoopState = {
      messages: state.messages.slice(-500),
      flockEggs: state.flockEggs,
      knownMemberIds: state.knownMemberIds || [],
      savedAt: state.savedAt || Date.now(),
    };
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf-8');
    fs.renameSync(tmpPath, filePath);
    return true;
  } catch {
    return false;
  }
}
