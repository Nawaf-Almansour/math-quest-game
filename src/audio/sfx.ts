/**
 * Low-level Web Audio helpers for synthesising short sound effects without
 * any binary asset files. Every effect is a one-shot oscillator/noise burst
 * with an envelope, so they're cheap to fire and need no decoding.
 */

export type WaveType = "sine" | "square" | "sawtooth" | "triangle";

/** Play a single oscillator note with an exponential decay envelope. */
export function playTone(
  ctx: AudioContext,
  opts: {
    type: WaveType;
    fromHz: number;
    toHz?: number;
    durationMs: number;
    volume?: number;
    delayMs?: number;
  },
): void {
  const now = ctx.currentTime + (opts.delayMs ?? 0) / 1000;
  const dur = opts.durationMs / 1000;
  const vol = opts.volume ?? 0.2;

  const osc = ctx.createOscillator();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.fromHz, now);
  if (opts.toHz !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.toHz), now + dur);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

/** A short burst of white noise (used for damage / impact). */
export function playNoise(
  ctx: AudioContext,
  opts: {
    durationMs: number;
    volume?: number;
    lowpassHz?: number;
    delayMs?: number;
  },
): void {
  const now = ctx.currentTime + (opts.delayMs ?? 0) / 1000;
  const dur = opts.durationMs / 1000;
  const vol = opts.volume ?? 0.2;

  const frames = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = opts.lowpassHz ?? 1200;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
  src.stop(now + dur + 0.02);
}
