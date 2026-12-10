import { ChickenProfile, ChatMessage, VoiceParticipant, OnlineGameRoom, OnlineGameMode } from '../types';

type Listener<T> = (data: T) => void;

export interface InitPayload {
  flock: ChickenProfile[];
  messages: ChatMessage[];
  voiceParticipants: VoiceParticipant[];
  rooms: OnlineGameRoom[];
}

class CoopSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private currentProfile: ChickenProfile | null = null;
  private pendingQueue: string[] = [];

  private initListeners = new Set<Listener<InitPayload>>();
  private flockListeners = new Set<Listener<ChickenProfile[]>>();
  private messageListeners = new Set<Listener<ChatMessage>>();
  private messageUpdateListeners = new Set<Listener<ChatMessage>>();
  private voiceListeners = new Set<Listener<VoiceParticipant[]>>();
  private roomsListeners = new Set<Listener<OnlineGameRoom[]>>();
  private roomListeners = new Set<Listener<OnlineGameRoom>>();
  private signalListeners = new Set<Listener<{ fromId: string; signal: unknown }>>();
  private statusListeners = new Set<Listener<boolean>>();

  private getWsUrl(): string {
    if (typeof window === 'undefined') return 'ws://localhost:3000/ws';
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const params = new URLSearchParams(window.location.search);
    const suffix = params.get('sandbox') === '1' ? '?sandbox=1' : '';
    return `${proto}//${window.location.host}/ws${suffix}`;
  }

  public connect(profile?: ChickenProfile) {
    if (profile) {
      this.currentProfile = profile;
    }

    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (profile && this.ws.readyState === WebSocket.OPEN) {
        this.send({ type: 'coop:join', profile });
      }
      return;
    }

    const ws = new WebSocket(this.getWsUrl());
    this.ws = ws;

    ws.onopen = () => {
      this.notifyStatus(true);
      if (this.currentProfile) {
        this.send({ type: 'coop:join', profile: this.currentProfile });
      }
      while (this.pendingQueue.length > 0) {
        const msg = this.pendingQueue.shift();
        if (msg && ws.readyState === WebSocket.OPEN) {
          ws.send(msg);
        }
      }
    };

    ws.onmessage = (event) => {
      let data: any;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!data || typeof data.type !== 'string') return;

      switch (data.type) {
        case 'init':
          this.initListeners.forEach((cb) => cb(data));
          break;
        case 'flock:sync':
          this.flockListeners.forEach((cb) => cb(data.flock || []));
          break;
        case 'chat:message':
          if (data.message) {
            this.messageListeners.forEach((cb) => cb(data.message));
          }
          break;
        case 'chat:update':
          if (data.message) {
            this.messageUpdateListeners.forEach((cb) => cb(data.message));
          }
          break;
        case 'voice:sync':
          this.voiceListeners.forEach((cb) => cb(data.participants || []));
          break;
        case 'games:sync':
          this.roomsListeners.forEach((cb) => cb(data.rooms || []));
          break;
        case 'game:sync':
          if (data.room) {
            this.roomListeners.forEach((cb) => cb(data.room));
          }
          break;
        case 'voice:signal':
          this.signalListeners.forEach((cb) => cb({ fromId: data.fromId, signal: data.signal }));
          break;
      }
    };

    ws.onclose = () => {
      this.notifyStatus(false);
      this.ws = null;
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        this.connect();
      }, 2000);
    };

    ws.onerror = () => {
      // Handled gracefully by onclose reconnect
    };
  }

  public send(payload: unknown) {
    const raw = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(raw);
    } else {
      this.pendingQueue.push(raw);
      if (!this.ws) {
        this.connect();
      }
    }
  }

  public updateProfile(profile: ChickenProfile) {
    this.currentProfile = profile;
    this.send({ type: 'coop:join', profile });
  }

  public createGameRoom(params: {
    roomId?: string;
    gameId: string;
    gameTitle: string;
    gameIcon: string;
    mode: OnlineGameMode;
    host: ChickenProfile;
    maxPlayers: number;
  }) {
    this.send({
      type: 'game:create',
      ...params,
    });
  }

  public joinGameRoom(roomId: string, player: ChickenProfile) {
    this.send({ type: 'game:join', roomId, player });
  }

  public leaveGameRoom(roomId: string, playerId: string) {
    this.send({ type: 'game:leave', roomId, playerId });
  }

  public startGameRoom(roomId: string) {
    this.send({ type: 'game:start', roomId });
  }

  public sendPaddleY(roomId: string, playerId: string, paddleY: number) {
    this.send({ type: 'game:paddle', roomId, playerId, paddleY });
  }

  public sendGameAction(roomId: string, playerId: string, payload: { points?: number; answerIndex?: number } = {}) {
    this.send({ type: 'game:action', roomId, playerId, ...payload });
  }

  public reactToMessage(messageId: string, emoji: string, chickenId: string) {
    this.send({ type: 'chat:react', messageId, emoji, chickenId });
  }

  public onInit(cb: Listener<InitPayload>) {
    this.initListeners.add(cb);
    return () => {
      this.initListeners.delete(cb);
    };
  }

  public onFlockSync(cb: Listener<ChickenProfile[]>) {
    this.flockListeners.add(cb);
    return () => {
      this.flockListeners.delete(cb);
    };
  }

  public onMessage(cb: Listener<ChatMessage>) {
    this.messageListeners.add(cb);
    return () => {
      this.messageListeners.delete(cb);
    };
  }

  public onMessageUpdate(cb: Listener<ChatMessage>) {
    this.messageUpdateListeners.add(cb);
    return () => {
      this.messageUpdateListeners.delete(cb);
    };
  }

  public onVoiceSync(cb: Listener<VoiceParticipant[]>) {
    this.voiceListeners.add(cb);
    return () => {
      this.voiceListeners.delete(cb);
    };
  }

  public onRoomsSync(cb: Listener<OnlineGameRoom[]>) {
    this.roomsListeners.add(cb);
    return () => {
      this.roomsListeners.delete(cb);
    };
  }

  public onRoomSync(cb: Listener<OnlineGameRoom>) {
    this.roomListeners.add(cb);
    return () => {
      this.roomListeners.delete(cb);
    };
  }

  public onConnectionChange(cb: Listener<boolean>) {
    this.statusListeners.add(cb);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private notifyStatus(connected: boolean) {
    this.statusListeners.forEach((cb) => cb(connected));
  }
}

export const coopSocket = new CoopSocketClient();
