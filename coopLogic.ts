import { FeatherColor, SoundBurstType } from '../types';

export const CHICKEN_TITLES = [
  'Captain',
  'Count',
  'Chief',
  'Mighty',
  'Lady',
  'Sir',
  'Baron',
  'Madame',
  'Dapper',
  'Fluffy',
  'Grumpy',
  'Biscuit',
  'Mochi',
  'Colonel',
  'Prince',
  'Princess',
];

export const CHICKEN_SURNAMES = [
  "PeckO'Roost",
  'Nuggetvon Fluff',
  'Peckington',
  'Featherington',
  'PeckyBeakman',
  'Hennessy',
  'Featherstone',
  'Scramble',
  'Clucksworth',
  'Eggbert',
  'Waddles',
  'Beaksley',
  'Omelette',
  'Combly',
  'Poppy',
  'Henny',
];

export function generateChickenName(existingName?: string): string {
  let attempts = 0;
  let newName = '';
  do {
    const title = CHICKEN_TITLES[Math.floor(Math.random() * CHICKEN_TITLES.length)];
    const surname = CHICKEN_SURNAMES[Math.floor(Math.random() * CHICKEN_SURNAMES.length)];
    newName = `${title} ${surname}`;
    attempts++;
  } while (newName === existingName && attempts < 10);

  return newName;
}

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type FileCategory = 'image' | 'audio' | 'document' | 'video' | 'archive' | 'other';

export function getFileCategory(mimeType: string, fileName: string): FileCategory {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';

  if (mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
    return 'image';
  }
  if (mimeType.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext)) {
    return 'audio';
  }
  if (mimeType.startsWith('video/') || ['mp4', 'webm', 'mov', 'mkv'].includes(ext)) {
    return 'video';
  }
  if (
    mimeType.includes('pdf') ||
    mimeType.includes('text') ||
    mimeType.includes('document') ||
    mimeType.includes('sheet') ||
    ['pdf', 'txt', 'md', 'doc', 'docx', 'csv', 'json'].includes(ext)
  ) {
    return 'document';
  }
  if (['zip', 'tar', 'gz', 'rar', '7z'].includes(ext)) {
    return 'archive';
  }
  return 'other';
}

export interface SoundBurstTheme {
  bg: string;
  text: string;
  border: string;
  soundName: 'bawk' | 'cluck' | 'honk' | 'peck';
  rotation: string;
}

export function getSoundBurstTheme(type: SoundBurstType): SoundBurstTheme {
  switch (type) {
    case 'BAWK!':
      return {
        bg: '#FF4757',
        text: '#FFFFFF',
        border: '#2B1E16',
        soundName: 'bawk',
        rotation: '-rotate-2',
      };
    case 'CLUCK':
      return {
        bg: '#8E44AD',
        text: '#FFFFFF',
        border: '#2B1E16',
        soundName: 'cluck',
        rotation: 'rotate-3',
      };
    case 'HONK':
      return {
        bg: '#FF9F1A',
        text: '#FFFFFF',
        border: '#2B1E16',
        soundName: 'honk',
        rotation: '-rotate-1',
      };
    case 'PECK PECK':
      return {
        bg: '#16A085',
        text: '#FFFFFF',
        border: '#2B1E16',
        soundName: 'peck',
        rotation: 'rotate-2',
      };
    case 'EGGCELLENT':
      return {
        bg: '#F1C40F',
        text: '#2B1E16',
        border: '#2B1E16',
        soundName: 'cluck',
        rotation: '-rotate-3',
      };
    case 'COOP DOWN':
      return {
        bg: '#2980B9',
        text: '#FFFFFF',
        border: '#2B1E16',
        soundName: 'bawk',
        rotation: 'rotate-1',
      };
    default:
      return {
        bg: '#FF4757',
        text: '#FFFFFF',
        border: '#2B1E16',
        soundName: 'bawk',
        rotation: 'rotate-0',
      };
  }
}

export function calculateEggGain(action: 'chat' | 'reaction' | 'upload'): number {
  switch (action) {
    case 'upload':
      return 3;
    case 'reaction':
      return 1;
    case 'chat':
      return 2;
  }
}

export function checkChickenOnline(lastActiveMs: number, idleThresholdMs: number = 60000): boolean {
  return Date.now() - lastActiveMs < idleThresholdMs;
}

export function getFeatherDescription(color: FeatherColor): string {
  switch (color) {
    case 'butter':
      return 'Butter feathers · fresh hatchling';
    case 'snow':
      return 'Snow feathers · fresh hatchling';
    case 'ginger':
      return 'Ginger feathers · fresh hatchling';
    case 'cocoa':
      return 'Cocoa feathers · fresh hatchling';
    case 'slate':
      return 'Slate feathers · fresh hatchling';
    case 'blush':
      return 'Blush feathers · fresh hatchling';
  }
}

export function formatVoiceDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

export const CHICKEN_REACTIONS = ['🐔', '🐥', '🥚', '🌽', '❤️', '😂'] as const;

export function toggleMessageReaction(
  reactions: Record<string, string[]> | undefined,
  emoji: string,
  chickenId: string
): Record<string, string[]> {
  const next: Record<string, string[]> = {};
  if (reactions) {
    for (const [key, users] of Object.entries(reactions)) {
      if (Array.isArray(users) && users.length > 0) {
        next[key] = [...users];
      }
    }
  }

  const currentUsers = next[emoji] || [];
  if (currentUsers.includes(chickenId)) {
    const filtered = currentUsers.filter((id) => id !== chickenId);
    if (filtered.length === 0) {
      delete next[emoji];
    } else {
      next[emoji] = filtered;
    }
  } else {
    next[emoji] = [...currentUsers, chickenId];
  }

  return next;
}

