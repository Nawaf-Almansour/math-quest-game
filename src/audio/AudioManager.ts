import { playTone, playNoise, type WaveType } from "./sfx.ts";

/**
 * Procedurally-generated audio for Math Quest. No binary sound files — every
 * effect and the background music loop are synthesised with the Web Audio API,
 * matching the project's "everything in code" art philosophy.
 *
 * A single shared instance lives on `game.registry` (key "audio") so any scene
 * can reach it via `this.game.registry.get("audio")`.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private muted = false;
  private musicVolume = 0.18;
  private sfxVolume = 0.25;

  /** Lazily create the AudioContext (browsers require a user gesture first). */
  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.musicGain.connect(this.masterGain);
    return this.ctx;
  }

  /** Resume the context after a user gesture (click/keydown). Safe to call repeatedly. */
  resume(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
    }
    return this.muted;
  }

  // --- One-shot SFX -------------------------------------------------------

  playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "square", fromHz: 220, toHz: 440, durationMs: 90, volume: this.sfxVolume });
  }

  playAirJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "triangle", fromHz: 330, toHz: 660, durationMs: 110, volume: this.sfxVolume });
  }

  playLand(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playNoise(ctx, { durationMs: 70, volume: this.sfxVolume * 0.6, lowpassHz: 800 });
  }

  playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playNoise(ctx, { durationMs: 120, volume: this.sfxVolume * 0.5, lowpassHz: 2000 });
    playTone(ctx, { type: "sawtooth", fromHz: 180, toHz: 540, durationMs: 120, volume: this.sfxVolume * 0.4 });
  }

  playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "sine", fromHz: 880, durationMs: 60, volume: this.sfxVolume });
    playTone(ctx, { type: "sine", fromHz: 1320, durationMs: 90, volume: this.sfxVolume, delayMs: 55 });
  }

  playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Quick descending arpeggio + a noise puff.
    playTone(ctx, { type: "square", fromHz: 660, durationMs: 70, volume: this.sfxVolume });
    playTone(ctx, { type: "square", fromHz: 440, durationMs: 70, volume: this.sfxVolume, delayMs: 60 });
    playTone(ctx, { type: "square", fromHz: 220, toHz: 110, durationMs: 140, volume: this.sfxVolume, delayMs: 120 });
    playNoise(ctx, { durationMs: 120, volume: this.sfxVolume * 0.4, lowpassHz: 1000, delayMs: 60 });
  }

  playDamage(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playNoise(ctx, { durationMs: 220, volume: this.sfxVolume * 0.7, lowpassHz: 600 });
    playTone(ctx, { type: "sawtooth", fromHz: 200, toHz: 60, durationMs: 240, volume: this.sfxVolume * 0.6 });
  }

  playWrong(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "sawtooth", fromHz: 300, toHz: 120, durationMs: 260, volume: this.sfxVolume * 0.7 });
  }

  playCorrect(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "sine", fromHz: 660, durationMs: 80, volume: this.sfxVolume });
    playTone(ctx, { type: "sine", fromHz: 990, durationMs: 120, volume: this.sfxVolume, delayMs: 70 });
  }

  playLucky(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) =>
      playTone(ctx, { type: "triangle", fromHz: f, durationMs: 110, volume: this.sfxVolume, delayMs: i * 80 }),
    );
  }

  // --- Background music ---------------------------------------------------

  /** A fast, upbeat arpeggio loop. Tempo scales with `tempoBpm`. */
  startMusic(tempoBpm = 132): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicTimer !== null) return;
    const stepMs = 60000 / tempoBpm / 2; // eighth notes
    // A minor-ish progression, bright enough to feel energetic.
    const pattern: { freq: number; type: WaveType }[] = [
      { freq: 330, type: "square" },
      { freq: 440, type: "square" },
      { freq: 523, type: "triangle" },
      { freq: 659, type: "triangle" },
      { freq: 440, type: "square" },
      { freq: 523, type: "triangle" },
      { freq: 392, type: "square" },
      { freq: 587, type: "triangle" },
    ];
    const tick = () => {
      if (!this.ctx || !this.musicGain) return;
      const note = pattern[this.musicStep % pattern.length];
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = note.type;
      osc.frequency.value = note.freq;
      const g = this.ctx.createGain();
      const dur = stepMs / 1000 * 0.9;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.5, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      // Soft bass pulse on the downbeat.
      if (this.musicStep % 4 === 0) {
        const bass = this.ctx.createOscillator();
        bass.type = "sine";
        bass.frequency.value = note.freq / 4;
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.exponentialRampToValueAtTime(0.6, now + 0.02);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.4);
        bass.connect(bg).connect(this.musicGain);
        bass.start(now);
        bass.stop(now + dur * 1.4 + 0.02);
      }
      this.musicStep++;
    };
    tick();
    this.musicTimer = window.setInterval(tick, stepMs);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
