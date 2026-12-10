// Web Audio API synthesized sound effects + haptic vibration for Bawk Club

export type SoundKind = 'tap' | 'bawk' | 'cluck' | 'honk' | 'peck' | 'egg' | 'upload';

export function getVibrationPattern(kind: SoundKind): number | number[] {
  switch (kind) {
    case 'bawk':
      return [24, 18, 34];
    case 'cluck':
      return [12, 16, 12];
    case 'honk':
      return [28, 14, 28];
    case 'peck':
      return 12;
    case 'egg':
      return [16, 12, 22];
    case 'upload':
      return [12, 14, 18, 14, 24];
    case 'tap':
    default:
      return 15;
  }
}

export function shouldPlayFallbackButtonSound(
  lastPlayedAtMs: number,
  nowMs: number,
  cooldownMs: number = 150
): boolean {
  if (lastPlayedAtMs < 0) return true;
  return nowMs - lastPlayedAtMs > cooldownMs;
}

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private lastPlayedAt: number = -1;

  constructor() {
    if (typeof window !== 'undefined') {
      this.isMuted = localStorage.getItem('bawk_muted') === 'true';
    }
  }

  private getNow(): number {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  private markPlayed() {
    this.lastPlayedAt = this.getNow();
  }

  public getLastPlayedAt(): number {
    return this.lastPlayedAt;
  }

  public vibrate(kindOrPattern: SoundKind | number | number[] = 'tap') {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    try {
      const pattern =
        typeof kindOrPattern === 'string' ? getVibrationPattern(kindOrPattern) : kindOrPattern;
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser gesture/permission restrictions on vibration
    }
  }

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // ignore autoplay resume rejections
      });
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    this.markPlayed();
    this.vibrate('tap');
    if (typeof window !== 'undefined') {
      localStorage.setItem('bawk_muted', String(this.isMuted));
    }
    if (!this.isMuted) {
      this.playCluck();
    }
    this.markPlayed();
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // Crisp UI Button Tap Sound + Haptic Vibration
  public playButtonClick() {
    this.markPlayed();
    this.vibrate('tap');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(780, t + 0.035);

    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.055);
  }

  // Chicken Bawk!
  public playBawk() {
    this.markPlayed();
    this.vibrate('bawk');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(750, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.28);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.3);
  }

  // Chicken Cluck
  public playCluck() {
    this.markPlayed();
    this.vibrate('cluck');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [0, 0.08].forEach((delay) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(450, t + delay);
      osc.frequency.exponentialRampToValueAtTime(180, t + delay + 0.06);

      gain.gain.setValueAtTime(0.2, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.06);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t + delay);
      osc.stop(t + delay + 0.07);
    });
  }

  // Comedic Honk
  public playHonk() {
    this.markPlayed();
    this.vibrate('honk');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(260, t);
    osc2.frequency.setValueAtTime(390, t);

    osc1.frequency.linearRampToValueAtTime(220, t + 0.22);
    osc2.frequency.linearRampToValueAtTime(330, t + 0.22);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.25);
    osc2.stop(t + 0.25);
  }

  // Peck sound
  public playPeck() {
    this.markPlayed();
    this.vibrate('peck');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.04);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.05);
  }

  // Egg lay pop!
  public playEggPop() {
    this.markPlayed();
    this.vibrate('egg');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(350, t);
    osc.frequency.exponentialRampToValueAtTime(950, t + 0.12);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.22);
  }

  // Quick UI Pop / Tap
  public playPop() {
    this.markPlayed();
    this.vibrate('tap');
    if (this.isMuted) return;
    this.initCtx();
    this.markPlayed();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.05);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.06);
  }

  // File upload ding
  public playUploadDing() {
    this.markPlayed();
    this.vibrate('upload');
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(start + 0.26);
    });
  }
}

export const sounds = new SoundManager();
