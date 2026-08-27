import { playTone, playNoise, type WaveType } from "./sfx.ts";

/**
 * Music mood layers for adaptive audio. The AudioManager smoothly
 * transitions between layers by cross-fading the per-layer gain nodes.
 */
export type MusicMood = "calm" | "exploration" | "combat" | "boss" | "victory";

interface MusicLayer {
  name: MusicMood;
  tempoBpm: number;
  pattern: { freq: number; type: WaveType }[];
  gain: GainNode | null;
}

/**
 * Procedurally-generated audio for Math Quest. No binary sound files — every
 * effect and the background music loop are synthesised with the Web Audio API,
 * matching the project's "everything in code" art philosophy.
 *
 * Phase 3 upgrade: adaptive music layers with cross-fade transitions,
 * expanded SFX catalog (wall jump, stomp, boss hit, phase change, secret,
 * checkpoint, hazard), and per-layer volume control.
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
  private currentMood: MusicMood = "calm";
  private layers: Map<MusicMood, MusicLayer> = new Map();
  private moodTransitionTimer: number | null = null;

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
    this.initLayers();
    return this.ctx;
  }

  /** Initialize all music mood layers with their own gain nodes. */
  private initLayers(): void {
    if (!this.ctx || !this.musicGain) return;

    const layerDefs: Omit<MusicLayer, "gain">[] = [
      {
        name: "calm",
        tempoBpm: 96,
        pattern: [
          { freq: 262, type: "sine" },
          { freq: 330, type: "sine" },
          { freq: 392, type: "sine" },
          { freq: 330, type: "sine" },
        ],
      },
      {
        name: "exploration",
        tempoBpm: 120,
        pattern: [
          { freq: 330, type: "square" },
          { freq: 440, type: "square" },
          { freq: 523, type: "triangle" },
          { freq: 659, type: "triangle" },
          { freq: 440, type: "square" },
          { freq: 523, type: "triangle" },
          { freq: 392, type: "square" },
          { freq: 587, type: "triangle" },
        ],
      },
      {
        name: "combat",
        tempoBpm: 140,
        pattern: [
          { freq: 196, type: "sawtooth" },
          { freq: 294, type: "square" },
          { freq: 196, type: "sawtooth" },
          { freq: 392, type: "square" },
          { freq: 247, type: "sawtooth" },
          { freq: 370, type: "square" },
          { freq: 196, type: "sawtooth" },
          { freq: 294, type: "square" },
        ],
      },
      {
        name: "boss",
        tempoBpm: 160,
        pattern: [
          { freq: 165, type: "sawtooth" },
          { freq: 165, type: "sawtooth" },
          { freq: 247, type: "square" },
          { freq: 165, type: "sawtooth" },
          { freq: 196, type: "sawtooth" },
          { freq: 165, type: "sawtooth" },
          { freq: 247, type: "square" },
          { freq: 294, type: "square" },
        ],
      },
      {
        name: "victory",
        tempoBpm: 128,
        pattern: [
          { freq: 523, type: "triangle" },
          { freq: 659, type: "triangle" },
          { freq: 784, type: "triangle" },
          { freq: 1047, type: "sine" },
          { freq: 784, type: "triangle" },
          { freq: 1047, type: "sine" },
          { freq: 880, type: "triangle" },
          { freq: 1047, type: "sine" },
        ],
      },
    ];

    for (const def of layerDefs) {
      const gain = this.ctx.createGain();
      gain.gain.value = def.name === "calm" ? 0.5 : 0;
      gain.connect(this.musicGain);
      this.layers.set(def.name, { ...def, gain });
    }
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

  /** Get the current music mood. */
  getMood(): MusicMood {
    return this.currentMood;
  }

  /**
   * Transition to a new music mood with a smooth cross-fade.
   * The old layer fades out over ~800ms while the new layer fades in.
   */
  setMood(mood: MusicMood): void {
    if (mood === this.currentMood) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const oldLayer = this.layers.get(this.currentMood);
    const newLayer = this.layers.get(mood);
    if (!newLayer) return;

    const now = ctx.currentTime;
    const fadeMs = 800;
    const fadeSec = fadeMs / 1000;

    // Fade out old layer.
    if (oldLayer?.gain) {
      oldLayer.gain.gain.cancelScheduledValues(now);
      oldLayer.gain.gain.setValueAtTime(oldLayer.gain.gain.value, now);
      oldLayer.gain.gain.linearRampToValueAtTime(0, now + fadeSec);
    }

    // Fade in new layer.
    if (newLayer.gain) {
      newLayer.gain.gain.cancelScheduledValues(now);
      newLayer.gain.gain.setValueAtTime(newLayer.gain.gain.value, now);
      newLayer.gain.gain.linearRampToValueAtTime(0.5, now + fadeSec);
    }

    this.currentMood = mood;

    // After the transition, adjust tempo if the music is playing.
    if (this.musicTimer !== null) {
      // Restart the music loop with the new tempo after fade completes.
      if (this.moodTransitionTimer !== null) {
        window.clearTimeout(this.moodTransitionTimer);
      }
      this.moodTransitionTimer = window.setTimeout(() => {
        this.stopMusic();
        this.startMusic();
      }, fadeMs);
    }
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

  // --- New SFX (Phase 3) --------------------------------------------------

  playWallJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "triangle", fromHz: 280, toHz: 520, durationMs: 100, volume: this.sfxVolume * 0.8 });
    playNoise(ctx, { durationMs: 60, volume: this.sfxVolume * 0.3, lowpassHz: 1500 });
  }

  playStomp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playNoise(ctx, { durationMs: 80, volume: this.sfxVolume * 0.7, lowpassHz: 500 });
    playTone(ctx, { type: "square", fromHz: 400, toHz: 100, durationMs: 100, volume: this.sfxVolume * 0.5 });
  }

  playBossHit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "sawtooth", fromHz: 150, toHz: 80, durationMs: 200, volume: this.sfxVolume * 0.8 });
    playNoise(ctx, { durationMs: 150, volume: this.sfxVolume * 0.5, lowpassHz: 800 });
  }

  playPhaseChange(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [330, 392, 523, 659];
    notes.forEach((f, i) =>
      playTone(ctx, { type: "square", fromHz: f, durationMs: 120, volume: this.sfxVolume * 0.6, delayMs: i * 60 }),
    );
  }

  playSecretReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((f, i) =>
      playTone(ctx, { type: "sine", fromHz: f, durationMs: 100, volume: this.sfxVolume * 0.7, delayMs: i * 50 }),
    );
  }

  playCheckpoint(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playTone(ctx, { type: "triangle", fromHz: 440, durationMs: 80, volume: this.sfxVolume });
    playTone(ctx, { type: "triangle", fromHz: 660, durationMs: 120, volume: this.sfxVolume, delayMs: 70 });
  }

  playHazard(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    playNoise(ctx, { durationMs: 150, volume: this.sfxVolume * 0.6, lowpassHz: 400 });
    playTone(ctx, { type: "sawtooth", fromHz: 120, toHz: 50, durationMs: 180, volume: this.sfxVolume * 0.5 });
  }

  playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) =>
      playTone(ctx, { type: "triangle", fromHz: f, durationMs: 180, volume: this.sfxVolume, delayMs: i * 120 }),
    );
  }

  // --- Background music ---------------------------------------------------

  /** Starts the adaptive music loop using the current mood's pattern + tempo. */
  startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicTimer !== null) return;

    const layer = this.layers.get(this.currentMood);
    if (!layer) return;

    const stepMs = 60000 / layer.tempoBpm / 2;
    const pattern = layer.pattern;

    const tick = () => {
      if (!this.ctx || !this.musicGain || !layer.gain) return;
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
      osc.connect(g).connect(layer.gain);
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
        bass.connect(bg).connect(layer.gain);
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
    if (this.moodTransitionTimer !== null) {
      window.clearTimeout(this.moodTransitionTimer);
      this.moodTransitionTimer = null;
    }
  }
}
