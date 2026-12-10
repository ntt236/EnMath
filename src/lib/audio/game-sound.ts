"use client";

/**
 * Zero-dependency Web Audio API Sound Engine for all 12 Bilingual Math 9 Mini-Games.
 * - Instant 0ms latency (no MP3 network delay or copyright risk)
 * - Dramatic Kahoot/Quizizz-inspired 124 BPM game-show BGM loop
 * - Combo-pitched Correct chime, playful Wrong buzz, decelerating Spin Wheel ticks,
 *   Card Flip, Pair Match pop, and Victory Fanfare
 * - Persisted user toggles (`localStorage`) + automatic pause on tab blur/unmount
 */

const STORAGE_SFX_KEY = "math9_game_sfx_v1";
const STORAGE_BGM_KEY = "math9_game_bgm_v1";

class GameSoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private bgmEnabled = true;
  private initializedPrefs = false;

  // BGM Scheduler state
  private bgmPlaying = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private nextNoteTime = 0;
  private bgmMasterGain: GainNode | null = null;

  // Wheel tick timeout handles (cleaned up if unmounted)
  private wheelTimers: number[] = [];

  private loadPrefs() {
    if (this.initializedPrefs || typeof window === "undefined") return;
    this.initializedPrefs = true;
    try {
      const savedSfx = window.localStorage.getItem(STORAGE_SFX_KEY);
      const savedBgm = window.localStorage.getItem(STORAGE_BGM_KEY);
      if (savedSfx !== null) this.sfxEnabled = savedSfx !== "0";
      if (savedBgm !== null) this.bgmEnabled = savedBgm !== "0";
    } catch {
      // Ignore storage access errors in private mode
    }
  }

  public getPrefs(): { sfx: boolean; bgm: boolean } {
    this.loadPrefs();
    return { sfx: this.sfxEnabled, bgm: this.bgmEnabled };
  }

  public setSfxEnabled(enabled: boolean) {
    this.loadPrefs();
    this.sfxEnabled = enabled;
    try {
      window.localStorage.setItem(STORAGE_SFX_KEY, enabled ? "1" : "0");
    } catch {
      // ignore
    }
    if (enabled) {
      this.playClick();
    }
  }

  public setBgmEnabled(enabled: boolean, shouldBePlayingNow = false) {
    this.loadPrefs();
    this.bgmEnabled = enabled;
    try {
      window.localStorage.setItem(STORAGE_BGM_KEY, enabled ? "1" : "0");
    } catch {
      // ignore
    }
    if (!enabled) {
      this.stopBgm();
    } else if (shouldBePlayingNow) {
      this.startBgm();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    this.loadPrefs();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      startTime?: number;
      endFreq?: number;
      attackSec?: number;
      destination?: AudioNode;
    } = {}
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = options.startTime ?? ctx.currentTime;
    const attack = options.attackSec ?? 0.008;
    const peakGain = options.gain ?? 0.14;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = options.type ?? "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (options.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.endFreq),
        now + durationSec
      );
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(options.destination ?? ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playHiHat(time: number, gainAmount: number, dest: AudioNode) {
    const ctx = this.ctx;
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.03);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(7500, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainAmount, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);

    noise.connect(filter);
    filter.connect(env);
    env.connect(dest);
    noise.start(time);
  }

  // =========================================================================
  // DRAMATIC QUIZ BACKGROUND LOOP (124 BPM, 16-step lookahead)
  // =========================================================================
  public startBgm() {
    this.loadPrefs();
    if (!this.bgmEnabled || this.bgmPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.bgmPlaying = true;
    this.bgmStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;

    // Dedicated soft master gain so BGM stays exciting yet gentle under SFX
    this.bgmMasterGain = ctx.createGain();
    this.bgmMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.bgmMasterGain.gain.linearRampToValueAtTime(0.62, ctx.currentTime + 0.35);
    this.bgmMasterGain.connect(ctx.destination);

    // 4-bar energetic quiz-show progression: C - G - Am - F (32 eighth-note steps)
    const bassFreqs = [
      130.81, 0, 130.81, 164.81, 196.0, 0, 164.81, 130.81, // C
      98.0, 0, 98.0, 123.47, 146.83, 0, 123.47, 98.0, // G
      110.0, 0, 110.0, 130.81, 164.81, 0, 130.81, 110.0, // Am
      87.31, 0, 87.31, 110.0, 130.81, 0, 146.83, 164.81, // F -> lead-in
    ];
    const arpFreqs = [
      523.25, 659.25, 783.99, 659.25, 523.25, 783.99, 659.25, 523.25,
      392.0, 493.88, 587.33, 493.88, 392.0, 587.33, 493.88, 392.0,
      440.0, 523.25, 659.25, 523.25, 440.0, 659.25, 523.25, 440.0,
      349.23, 440.0, 523.25, 440.0, 392.0, 493.88, 587.33, 659.25,
    ];

    const eighthSec = 60 / 124 / 2; // ~0.242s per eighth-note

    const schedule = () => {
      if (!this.bgmPlaying || !this.ctx || !this.bgmMasterGain) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.nextNoteTime = this.ctx.currentTime + 0.08;
        return;
      }

      while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
        const idx = this.bgmStep % 32;
        const t = this.nextNoteTime;

        // Warm driving pulse bass
        const bf = bassFreqs[idx];
        if (bf > 0) {
          this.playTone(bf, eighthSec * 0.85, {
            type: "triangle",
            gain: 0.085,
            startTime: t,
            attackSec: 0.01,
            destination: this.bgmMasterGain,
          });
        }

        // Playful sparkling quiz synth arpeggio (gentle low volume)
        const af = arpFreqs[idx];
        if (idx % 2 === 0 || idx % 8 === 7) {
          this.playTone(af, eighthSec * 0.72, {
            type: "sine",
            gain: 0.036,
            startTime: t,
            attackSec: 0.008,
            destination: this.bgmMasterGain,
          });
        }

        // Subtle rhythmic hi-hat tick for quiz-show tension
        if (idx % 2 === 1) {
          this.playHiHat(t, 0.018, this.bgmMasterGain);
        } else if (idx % 4 === 0) {
          // Soft low kick thump on downbeats
          this.playTone(108, 0.085, {
            type: "sine",
            endFreq: 42,
            gain: 0.09,
            startTime: t,
            attackSec: 0.004,
            destination: this.bgmMasterGain,
          });
        }

        this.nextNoteTime += eighthSec;
        this.bgmStep += 1;
      }
    };

    this.bgmTimer = window.setInterval(schedule, 55);
    schedule();
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmMasterGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setValueAtTime(
          Math.max(0.0001, this.bgmMasterGain.gain.value),
          now
        );
        this.bgmMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      } catch {
        // ignore
      }
      const gainNode = this.bgmMasterGain;
      this.bgmMasterGain = null;
      window.setTimeout(() => {
        try {
          gainNode.disconnect();
        } catch {
          // ignore
        }
      }, 220);
    }
  }

  // =========================================================================
  // INTERACTIVE SFX SUITE
  // =========================================================================
  public playClick() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    this.playTone(620, 0.045, { type: "triangle", endFreq: 460, gain: 0.08 });
  }

  public playFlip() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    this.playTone(340, 0.065, { type: "sine", endFreq: 660, gain: 0.1 });
  }

  public playStart() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, i === 3 ? 0.26 : 0.11, {
        type: "triangle",
        gain: 0.14,
        startTime: t + i * 0.065,
      });
    });
  }

  public playCorrect(streak = 1) {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Escalate pitch slightly for exciting streaks (capped at +6 semitones)
    const semitoneBoost = Math.min(Math.max(0, streak - 1), 6);
    const ratio = Math.pow(2, semitoneBoost / 12);
    this.playTone(587.33 * ratio, 0.12, {
      type: "triangle",
      gain: 0.16,
      startTime: t,
    });
    this.playTone(880.0 * ratio, 0.28, {
      type: "triangle",
      gain: 0.18,
      startTime: t + 0.08,
    });
    if (streak >= 3) {
      // Shimmering bonus overtone on 3+ combo streak
      this.playTone(1174.66 * ratio, 0.32, {
        type: "sine",
        gain: 0.12,
        startTime: t + 0.15,
      });
    }
  }

  public playWrong() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(680, t);
    filter.connect(ctx.destination);

    this.playTone(230, 0.14, {
      type: "sawtooth",
      endFreq: 195,
      gain: 0.11,
      startTime: t,
      destination: filter,
    });
    this.playTone(185, 0.22, {
      type: "sawtooth",
      endFreq: 140,
      gain: 0.11,
      startTime: t + 0.11,
      destination: filter,
    });
  }

  public playMatch() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.playTone(659.25, 0.1, { type: "sine", gain: 0.14, startTime: t });
    this.playTone(987.77, 0.2, {
      type: "triangle",
      gain: 0.15,
      startTime: t + 0.07,
    });
  }

  public playWheelSpin(durationMs = 1220) {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    this.clearWheelTimers();

    // Decelerating peg-tick schedule matching cubic-bezier(0.18, 0.88, 0.22, 1)
    const tickCount = 17;
    for (let i = 0; i < tickCount; i++) {
      const progress = i / (tickCount - 1);
      // Cubic ease-in time spacing -> rapid ticks at start, dramatic slow ticks at end
      const delayMs = Math.round(Math.pow(progress, 2.35) * (durationMs - 80));
      const handle = window.setTimeout(() => {
        if (!this.sfxEnabled) return;
        const pitch = 780 - progress * 240;
        this.playTone(pitch, 0.032, {
          type: "triangle",
          endFreq: pitch * 0.72,
          gain: 0.1,
        });
      }, delayMs);
      this.wheelTimers.push(handle);
    }

    // Bright chime when wheel lands
    const landHandle = window.setTimeout(() => {
      if (!this.sfxEnabled) return;
      this.playMatch();
    }, durationMs);
    this.wheelTimers.push(landHandle);
  }

  public clearWheelTimers() {
    for (const id of this.wheelTimers) {
      window.clearTimeout(id);
    }
    this.wheelTimers = [];
  }

  public playVictory() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const melody: Array<{ f: number; at: number; dur: number }> = [
      { f: 523.25, at: 0, dur: 0.12 }, // C5
      { f: 659.25, at: 0.11, dur: 0.12 }, // E5
      { f: 783.99, at: 0.22, dur: 0.12 }, // G5
      { f: 1046.5, at: 0.34, dur: 0.26 }, // C6
      { f: 783.99, at: 0.54, dur: 0.13 }, // G5
      { f: 1046.5, at: 0.68, dur: 0.52 }, // C6 triumphant hold
    ];
    for (const m of melody) {
      this.playTone(m.f, m.dur, {
        type: "triangle",
        gain: 0.17,
        startTime: t + m.at,
      });
    }
    // Warm final C major triad
    this.playTone(523.25, 0.5, { type: "sine", gain: 0.09, startTime: t + 0.68 });
    this.playTone(659.25, 0.5, { type: "sine", gain: 0.09, startTime: t + 0.68 });
  }

  public playComplete() {
    this.loadPrefs();
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.playTone(440.0, 0.14, { type: "triangle", gain: 0.13, startTime: t });
    this.playTone(523.25, 0.16, {
      type: "triangle",
      gain: 0.14,
      startTime: t + 0.12,
    });
    this.playTone(659.25, 0.34, {
      type: "triangle",
      gain: 0.15,
      startTime: t + 0.25,
    });
  }
}

export const gameSound = new GameSoundEngine();
