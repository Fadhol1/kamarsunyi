'use client';

/**
 * Mesin suara ambien berbasis Web Audio API.
 * Semua suara disintesis di browser — tidak ada file MP3 yang bisa 404.
 */

export type AmbientChannel = 'brown' | 'white' | 'rain';

const BUFFER_SECONDS = 8;

// Skala per kanal agar volume terasa seimbang di telinga.
const CHANNEL_SCALE: Record<AmbientChannel, number> = {
  brown: 0.9,
  white: 0.22,
  rain: 0.75,
};

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

interface ChannelNodes {
  source: AudioBufferSourceNode | null;
  gain: GainNode;
  input: AudioNode; // titik masuk rantai filter
  volume: number;
}

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private channels: Partial<Record<AmbientChannel, ChannelNodes>> = {};
  private buffers: Partial<Record<AmbientChannel, AudioBuffer>> = {};
  private masterVolume = 0.7;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.masterVolume;
      // Kompresor lembut supaya tidak pernah clipping saat semua kanal dinyalakan.
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 3;
      this.master.connect(compressor).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  /** Panggil dari interaksi user (klik/geser) agar AudioContext boleh berbunyi. */
  unlock() {
    this.ensureContext();
  }

  private makeBuffer(type: AmbientChannel): AudioBuffer {
    const ctx = this.ctx!;
    const cached = this.buffers[type];
    if (cached) return cached;

    const length = Math.floor(ctx.sampleRate * BUFFER_SECONDS);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (type === 'white') {
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      } else if (type === 'brown') {
        let last = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.5;
        }
      } else {
        // Rain: pink noise (Paul Kellet) + tetesan air acak yang "dipanggang" ke buffer.
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
          b6 = white * 0.115926;
        }
        const drops = BUFFER_SECONDS * 55;
        for (let d = 0; d < drops; d++) {
          const start = Math.floor(Math.random() * length);
          const dropLen = Math.floor(ctx.sampleRate * (0.004 + Math.random() * 0.018));
          const amp = 0.05 + Math.random() * 0.22;
          let prev = 0;
          for (let j = 0; j < dropLen; j++) {
            const idx = (start + j) % length;
            const env = Math.exp((-6 * j) / dropLen);
            const n = Math.random() * 2 - 1;
            const hp = n - prev; // high-pass sederhana → bunyi "tik" yang renyah
            prev = n;
            data[idx] += hp * amp * env;
          }
        }
      }
      // Crossfade ujung buffer supaya loop mulus tanpa klik.
      const fade = Math.floor(ctx.sampleRate * 0.05);
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] = data[i] * t + data[length - fade + i] * (1 - t);
      }
    }

    this.buffers[type] = buffer;
    return buffer;
  }

  private getChannel(type: AmbientChannel): ChannelNodes | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return null;
    const existing = this.channels[type];
    if (existing) return existing;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    let input: AudioNode = gain;

    if (type === 'rain') {
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 350;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 7000;
      // Hembusan pelan: LFO sangat lambat memodulasi volume hujan.
      const swell = ctx.createGain();
      swell.gain.value = 0.85;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.15;
      lfo.connect(lfoDepth).connect(swell.gain);
      lfo.start();
      highpass.connect(lowpass).connect(swell).connect(gain);
      input = highpass;
    } else if (type === 'white') {
      // Sedikit dilembutkan agar tidak terlalu tajam.
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 9000;
      lowpass.connect(gain);
      input = lowpass;
    }

    gain.connect(this.master);
    const nodes: ChannelNodes = { source: null, gain, input, volume: 0 };
    this.channels[type] = nodes;
    return nodes;
  }

  setChannelVolume(type: AmbientChannel, volume: number) {
    const v = Math.min(1, Math.max(0, volume));
    const nodes = this.getChannel(type);
    if (!nodes || !this.ctx) return;
    nodes.volume = v;

    if (v > 0 && !nodes.source) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.makeBuffer(type);
      source.loop = true;
      source.connect(nodes.input);
      source.start();
      nodes.source = source;
    }

    const now = this.ctx.currentTime;
    nodes.gain.gain.cancelScheduledValues(now);
    nodes.gain.gain.setTargetAtTime(v * v * CHANNEL_SCALE[type], now, 0.12);

    if (v === 0 && nodes.source) {
      const src = nodes.source;
      nodes.source = null;
      try {
        src.stop(now + 0.6);
      } catch {
        /* sudah berhenti */
      }
    }
  }

  setMasterVolume(volume: number) {
    this.masterVolume = Math.min(1, Math.max(0, volume));
    this.applyMaster();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.applyMaster();
  }

  private applyMaster() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, now, 0.08);
  }

  /** Lonceng lembut saat sesi selesai (oscillator, tidak lewat master mute). */
  playChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = 0.16;
    out.connect(ctx.destination);

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + 0.05 + i * 0.22;
      [1, 2.01].forEach((mult, h) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * mult;
        const env = ctx.createGain();
        const peak = h === 0 ? 0.6 : 0.12;
        env.gain.setValueAtTime(0.0001, start);
        env.gain.exponentialRampToValueAtTime(peak, start + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 2.8);
        osc.connect(env).connect(out);
        osc.start(start);
        osc.stop(start + 3);
      });
    });
    setTimeout(() => out.disconnect(), 4500);
  }

  stopAll() {
    (Object.keys(this.channels) as AmbientChannel[]).forEach((c) => this.setChannelVolume(c, 0));
  }
}

let engine: AmbientEngine | null = null;

export function getAmbientEngine(): AmbientEngine {
  if (!engine) engine = new AmbientEngine();
  return engine;
}
