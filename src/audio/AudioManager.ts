import { Howl, Howler } from 'howler';
import type { Sounds } from '../data/schema';
import { assetExists } from '../data/assets';

export type SoundName = 'click' | 'missionPassed' | 'pickup' | 'footstep' | 'talk';

/**
 * All game audio. Sound files named in portfolio.json → `sounds` play through Howler when
 * they exist; everything else is synthesized with WebAudio, so the game has sound with no
 * audio assets at all. Nothing plays until `unlock()` runs from a user gesture (browsers
 * block autoplay).
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private ambientStop: (() => void) | null = null;
  private files: Partial<Record<keyof Sounds, Howl>> = {};
  private enabled = true;
  private volume = 0.6;
  unlocked = false;

  private sounds: Sounds = {};

  /** Remember supplied sound files; they're loaded on unlock (no AudioContext before a gesture). */
  configure(sounds: Sounds) {
    this.sounds = sounds;
    if (this.unlocked) this.loadFiles();
  }

  private loadFiles() {
    for (const [key, src] of Object.entries(this.sounds) as Array<
      [keyof Sounds, string | undefined]
    >) {
      if (!assetExists(src) || this.files[key]) continue;
      this.files[key] = new Howl({
        src: [src],
        loop: key === 'ambient' || key === 'engine',
        volume: key === 'ambient' ? 0.35 : 0.8,
        preload: true,
      });
    }
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.loadFiles();
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyVolume();
      void this.ctx.resume();
    } catch {
      this.ctx = null; // WebAudio unavailable: synth sounds are skipped
    }
  }

  setVolume(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = volume;
    this.applyVolume();
  }

  private applyVolume() {
    const v = this.enabled ? this.volume : 0;
    Howler.volume(v);
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  play(name: SoundName, variant = 0) {
    if (!this.unlocked || !this.enabled) return;
    const file = name === 'talk' ? undefined : this.files[name];
    if (file) {
      if (name === 'footstep') file.rate(0.9 + (variant % 2) * 0.15);
      file.play();
      return;
    }
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    switch (name) {
      case 'click':
        this.tone(660, t, 0.04, 0.12, 'square');
        break;
      case 'talk':
        this.tone(320 + (variant % 5) * 40, t, 0.03, 0.05, 'square');
        break;
      case 'pickup':
        this.tone(880, t, 0.12, 0.25, 'sine');
        this.tone(1320, t + 0.09, 0.2, 0.22, 'sine');
        break;
      case 'missionPassed':
        // Rising arpeggio with a held top note.
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, t + i * 0.11, i === 3 ? 0.9 : 0.18, 0.22, 'triangle'),
        );
        break;
      case 'footstep':
        this.thump(t, variant);
        break;
    }
  }

  /** Short enveloped oscillator note. */
  private tone(freq: number, start: number, duration: number, gain: number, type: OscillatorType) {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g).connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private noiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noise) {
      // Brown noise: integrated white noise, soft and rumbly.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = last * 3.5;
      }
      this.noise = buf;
    }
    return this.noise;
  }

  /** Footstep: a filtered noise tap, pitch alternating left/right. */
  private thump(start: number, variant: number) {
    const ctx = this.ctx;
    const out = this.master;
    const buf = this.noiseBuffer();
    if (!ctx || !out || !buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = variant % 2 ? 900 : 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
    src.connect(filter).connect(g).connect(out);
    src.start(start, Math.random() * 1.5, 0.1);
  }

  /** City ambience: the supplied loop, or a quiet low rumble with a slow swell. */
  startAmbient() {
    if (!this.unlocked || this.ambientStop) return;
    const file = this.files.ambient;
    if (file) {
      const id = file.play();
      this.ambientStop = () => file.stop(id);
      return;
    }
    const ctx = this.ctx;
    const out = this.master;
    const buf = this.noiseBuffer();
    if (!ctx || !out || !buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.value = 0.07;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(out);
    src.start();
    lfo.start();
    this.ambientStop = () => {
      src.stop();
      lfo.stop();
    };
  }

  stopAmbient() {
    this.ambientStop?.();
    this.ambientStop = null;
  }

  private engine: {
    osc: OscillatorNode;
    sub: OscillatorNode;
    gain: GainNode;
    filter: BiquadFilterNode;
  } | null = null;
  private engineFileId: number | null = null;

  /** Engine loop while driving: the supplied file, or two detuned oscillators through a filter. */
  startEngine() {
    if (!this.unlocked || this.engine || this.engineFileId !== null) return;
    const file = this.files.engine;
    if (file) {
      this.engineFileId = file.play();
      return;
    }
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    sub.type = 'square';
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    gain.gain.value = 0;
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain).connect(out);
    osc.start();
    sub.start();
    this.engine = { osc, sub, gain, filter };
  }

  /** @param speed01 0–1 share of top speed  @param throttle 0–1 pedal */
  setEngine(speed01: number, throttle: number) {
    const file = this.files.engine;
    if (file && this.engineFileId !== null) {
      file.rate(0.7 + speed01 * 1.1, this.engineFileId);
      file.volume(0.35 + throttle * 0.35, this.engineFileId);
      return;
    }
    const e = this.engine;
    const ctx = this.ctx;
    if (!e || !ctx) return;
    const t = ctx.currentTime;
    const f = 42 + speed01 * 110 + throttle * 12;
    e.osc.frequency.setTargetAtTime(f, t, 0.08);
    e.sub.frequency.setTargetAtTime(f * 0.5, t, 0.08);
    e.filter.frequency.setTargetAtTime(380 + speed01 * 900 + throttle * 400, t, 0.1);
    e.gain.gain.setTargetAtTime(0.05 + throttle * 0.06 + speed01 * 0.04, t, 0.1);
  }

  stopEngine() {
    if (this.engineFileId !== null) {
      this.files.engine?.stop(this.engineFileId);
      this.engineFileId = null;
    }
    const e = this.engine;
    if (!e || !this.ctx) return;
    const t = this.ctx.currentTime;
    e.gain.gain.setTargetAtTime(0, t, 0.08);
    e.osc.stop(t + 0.4);
    e.sub.stop(t + 0.4);
    this.engine = null;
  }

  /** Release everything (Game unmount). */
  dispose() {
    this.stopAmbient();
    this.stopEngine();
    Object.values(this.files).forEach((h) => h?.unload());
    this.files = {};
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.unlocked = false;
  }
}

export const audio = new AudioManager();
