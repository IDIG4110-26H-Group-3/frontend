import type { RealtimeMessageDto } from "../model/dto/RealtimeMessageDto";
import type { ConnectionManager } from "./ConnectionManager";
import type { TokenStore } from "./TokenStore";
import { ApiEndpoints } from "./config/ApiEndpoints";

export type RealtimeListener = (message: RealtimeMessageDto) => void;

/** Anything that can push live updates: real SSE client or the emulator. */
export interface RealtimeSource {
  subscribe(listener: RealtimeListener): () => void;
}

/**
 * Live updates from the backend using Server-Sent Events (GET /stream).
 * One shared connection for the whole app; opened on first subscriber,
 * closed when the last one leaves. Reconnects when the active backend
 * changes (local <-> cloud) or the stream drops.
 *
 * EventSource cannot send headers, so the token is passed as a query
 * parameter. The backend must accept `?token=` on /stream only.
 */
export class SseRealtimeClient implements RealtimeSource {
  private listeners = new Set<RealtimeListener>();
  private source: EventSource | null = null;
  private currentUrl: string | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelayMs = 1000;
  private unsubscribeConnection: (() => void) | null = null;

  constructor(
    private readonly connection: ConnectionManager,
    private readonly tokens: TokenStore,
  ) {}

  subscribe(listener: RealtimeListener): () => void {
    this.listeners.add(listener);
    if (this.listeners.size === 1) this.open();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.close();
    };
  }

  private open(): void {
    this.unsubscribeConnection = this.connection.state.subscribe(() => this.connect());
    this.connect();
  }

  private connect(): void {
    const baseUrl = this.connection.baseUrl;
    const token = this.tokens.get();
    if (!baseUrl || !token) {
      this.closeSource();
      return;
    }
    const url = `${baseUrl}${ApiEndpoints.STREAM}?token=${encodeURIComponent(token)}`;
    if (url === this.currentUrl && this.source) return;

    this.closeSource();
    this.currentUrl = url;
    const source = new EventSource(url);
    this.source = source;

    source.onopen = () => {
      this.retryDelayMs = 1000;
    };
    source.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as RealtimeMessageDto;
        this.listeners.forEach((listener) => listener(message));
      } catch (error) {
        console.warn("Ignoring malformed realtime message", error);
      }
    };
    source.onerror = () => {
      this.closeSource();
      this.connection.reportNetworkFailure();
      this.retryTimer = setTimeout(() => this.connect(), this.retryDelayMs);
      this.retryDelayMs = Math.min(this.retryDelayMs * 2, 30_000);
    };
  }

  private closeSource(): void {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.source?.close();
    this.source = null;
    this.currentUrl = null;
  }

  private close(): void {
    this.unsubscribeConnection?.();
    this.unsubscribeConnection = null;
    this.closeSource();
  }
}
