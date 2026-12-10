// Cross-browser Fullscreen manager with graceful full-viewport fallback for iframe environments

export interface FullscreenDecision {
  action: 'request_native' | 'exit_native' | 'toggle_fallback';
  nextFallback: boolean;
}

export function computeNextFullscreenAction(
  isNativeFullscreen: boolean,
  isFallbackFullscreen: boolean,
  supportsNative: boolean
): FullscreenDecision {
  if (isNativeFullscreen) {
    return { action: 'exit_native', nextFallback: false };
  }
  if (supportsNative && !isFallbackFullscreen) {
    return { action: 'request_native', nextFallback: false };
  }
  return { action: 'toggle_fallback', nextFallback: !isFallbackFullscreen };
}

type FullscreenListener = (active: boolean) => void;

class FullscreenManager {
  private fallbackActive: boolean = false;
  private listeners = new Set<FullscreenListener>();
  private initialized: boolean = false;

  private ensureListeners() {
    if (this.initialized || typeof document === 'undefined') return;
    this.initialized = true;

    const notify = () => {
      const active = this.isFullscreen();
      this.listeners.forEach((cb) => cb(active));
    };

    document.addEventListener('fullscreenchange', notify);
    document.addEventListener('webkitfullscreenchange', notify);
  }

  public getNativeElement(): Element | null {
    if (typeof document === 'undefined') return null;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return doc.fullscreenElement || doc.webkitFullscreenElement || null;
  }

  public isNativeSupported(): boolean {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    return Boolean(
      document.fullscreenEnabled !== false &&
        (typeof root.requestFullscreen === 'function' ||
          typeof root.webkitRequestFullscreen === 'function')
    );
  }

  public isFullscreen(): boolean {
    return Boolean(this.getNativeElement()) || this.fallbackActive;
  }

  public async toggle(): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    this.ensureListeners();

    const isNative = Boolean(this.getNativeElement());
    const decision = computeNextFullscreenAction(
      isNative,
      this.fallbackActive,
      this.isNativeSupported()
    );

    if (decision.action === 'exit_native') {
      try {
        const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
        if (typeof doc.exitFullscreen === 'function') {
          await doc.exitFullscreen();
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // ignore exit errors
      }
      this.fallbackActive = false;
      this.notifyAll();
      return this.isFullscreen();
    }

    if (decision.action === 'request_native') {
      try {
        const root = document.documentElement as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        };
        if (typeof root.requestFullscreen === 'function') {
          await root.requestFullscreen();
        } else if (typeof root.webkitRequestFullscreen === 'function') {
          await root.webkitRequestFullscreen();
        }
        this.fallbackActive = false;
        this.notifyAll();
        return this.isFullscreen();
      } catch {
        // Fallback when iframe policy blocks native fullscreen
        this.fallbackActive = true;
        this.notifyAll();
        return true;
      }
    }

    this.fallbackActive = decision.nextFallback;
    this.notifyAll();
    return this.isFullscreen();
  }

  public subscribe(cb: FullscreenListener): () => void {
    this.ensureListeners();
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notifyAll() {
    const active = this.isFullscreen();
    this.listeners.forEach((cb) => cb(active));
  }
}

export const fullscreenManager = new FullscreenManager();
