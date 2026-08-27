import type {
  AnalyticsEvent,
  AnalyticsEventType,
  AnalyticsEventPayload,
} from "./events.ts";

/**
 * Pluggable analytics sink. Implementations can log to console (dev),
 * do nothing (production fallback), or send to a remote backend (later).
 */
export interface AnalyticsSink {
  send<E extends AnalyticsEventType>(event: AnalyticsEvent<E>): void;
}

/** Dev sink: logs events to the console. */
export class ConsoleAnalytics implements AnalyticsSink {
  send<E extends AnalyticsEventType>(event: AnalyticsEvent<E>): void {
    // eslint-disable-next-line no-console
    console.log(`[analytics] ${event.type}`, event.payload);
  }
}

/** Noop sink: discards all events. */
export class NoopAnalytics implements AnalyticsSink {
  send(): void {}
}

/**
 * Central analytics manager. Generates a session id, determines the device
 * class, and dispatches typed events to the configured sink. Also keeps an
 * in-memory ring buffer for debugging / batched flushing.
 */
export class Analytics {
  private sink: AnalyticsSink;
  private readonly sessionId: string;
  private readonly deviceClass: ReturnType<typeof detectDeviceClass>;
  private ringBuffer: AnalyticsEvent[] = [];
  private readonly ringBufferSize: number;

  constructor(sink?: AnalyticsSink, ringBufferSize = 50) {
    this.sink = sink ?? (import.meta.env.DEV ? new ConsoleAnalytics() : new NoopAnalytics());
    this.sessionId = generateSessionId();
    this.deviceClass = detectDeviceClass();
    this.ringBufferSize = ringBufferSize;
  }

  setSink(sink: AnalyticsSink): void {
    this.sink = sink;
  }

  get session(): string {
    return this.sessionId;
  }

  /** Emit a typed analytics event. */
  emit<E extends AnalyticsEventType>(
    type: E,
    payload: Omit<AnalyticsEventPayload<E>, "sessionId" | "deviceClass" | "timestamp">,
  ): void {
    const event = {
      type,
      payload: {
        ...payload,
        sessionId: this.sessionId,
        deviceClass: this.deviceClass,
        timestamp: Date.now(),
      },
    } as AnalyticsEvent<E>;
    this.sink.send(event);
    this.ringBuffer.push(event);
    if (this.ringBuffer.length > this.ringBufferSize) {
      this.ringBuffer.shift();
    }
  }

  /** Returns a copy of the in-memory event ring buffer. */
  getRecentEvents(): AnalyticsEvent[] {
    return [...this.ringBuffer];
  }

  /** Flush the ring buffer (e.g. before persisting). Returns the flushed events. */
  flush(): AnalyticsEvent[] {
    const events = this.ringBuffer;
    this.ringBuffer = [];
    return events;
  }
}

/** Generates a short random session id. */
function generateSessionId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Detects the device class from the viewport width. */
export function detectDeviceClass(): "desktop" | "tablet" | "mobile" {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}
