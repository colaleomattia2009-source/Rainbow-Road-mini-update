import { getCustomTrackRecord } from '../services/customMusicStorage';
import { MusicStyleId, SkinId } from './types';

export type SfxType =
  | 'hover'
  | 'click'
  | 'pickup'
  | 'powerup'
  | 'powerActivate'
  | 'shieldSave'
  | 'impact'
  | 'wipeout'
  | 'victory'
  | 'archPass';

interface TrackPreset {
  bpm: number;
  bassNotes: number[];
  chords: number[][];
  arpNotes: number[];
  leadNotes: number[];
  wave: OscillatorType;
  cutoff: number;
  resonance: number;
}

// 32-step phrases for Undertale, No Batidão, and Fenomenal for rich non-repetitive grooves
const UNDERTALE_LEAD = [
  293.66, 293.66, 587.33, 0, 440.0, 0, 415.3, 392.0,
  349.23, 293.66, 349.23, 392.0, 261.63, 261.63, 587.33, 0,
  440.0, 0, 415.3, 392.0, 349.23, 293.66, 349.23, 392.0,
  246.94, 246.94, 587.33, 0, 440.0, 415.3, 392.0, 440.0,
];
const UNDERTALE_BASS = [
  146.83, 146.83, 146.83, 146.83, 146.83, 146.83, 146.83, 146.83,
  130.81, 130.81, 130.81, 130.81, 130.81, 130.81, 130.81, 130.81,
  123.47, 123.47, 123.47, 123.47, 123.47, 123.47, 123.47, 123.47,
  116.54, 116.54, 130.81, 130.81, 146.83, 174.61, 196.0, 220.0,
];

const BATIDAO_COWBELL = [
  659.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0,
  659.25, 0, 880.0, 783.99, 659.25, 0, 523.25, 587.33,
  659.25, 659.25, 0, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 0, 659.25, 523.25, 493.88, 0, 523.25, 587.33,
];
const BATIDAO_808 = [
  55.0, 0, 0, 55.0, 0, 0, 65.41, 0,
  55.0, 0, 49.0, 0, 55.0, 0, 73.42, 65.41,
  55.0, 0, 0, 55.0, 0, 0, 82.41, 0,
  65.41, 0, 58.27, 0, 55.0, 0, 49.0, 43.65,
];

const FENOMENAL_HOOK = [
  523.25, 0, 622.25, 0, 587.33, 523.25, 0, 392.0,
  466.16, 0, 523.25, 622.25, 0, 587.33, 523.25, 0,
  698.46, 0, 622.25, 587.33, 523.25, 0, 466.16, 0,
  523.25, 622.25, 783.99, 0, 698.46, 622.25, 587.33, 523.25,
];
const FENOMENAL_808 = [
  65.41, 0, 0, 65.41, 0, 0, 77.78, 0,
  65.41, 0, 0, 58.27, 0, 0, 73.42, 87.31,
  65.41, 0, 0, 65.41, 0, 0, 98.0, 0,
  77.78, 0, 73.42, 0, 65.41, 0, 58.27, 65.41,
];

const TRACK_PRESETS: Record<MusicStyleId, TrackPreset> = {
  undertale: {
    bpm: 148,
    bassNotes: UNDERTALE_BASS,
    chords: [
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [246.94, 293.66, 349.23],
      [233.08, 293.66, 392.0],
    ],
    arpNotes: [587.33, 698.46, 880.0, 1174.66, 880.0, 698.46, 587.33, 880.0],
    leadNotes: UNDERTALE_LEAD,
    wave: 'square',
    cutoff: 3200,
    resonance: 2.5,
  },
  batidao: {
    bpm: 132,
    bassNotes: BATIDAO_808,
    chords: [
      [110.0, 130.81, 164.81],
      [98.0, 123.47, 146.83],
      [110.0, 130.81, 164.81],
      [87.31, 110.0, 130.81],
    ],
    arpNotes: BATIDAO_COWBELL,
    leadNotes: BATIDAO_COWBELL,
    wave: 'sawtooth',
    cutoff: 1900,
    resonance: 4.5,
  },
  fenomenal: {
    bpm: 136,
    bassNotes: FENOMENAL_808,
    chords: [
      [130.81, 155.56, 196.0],
      [116.54, 146.83, 174.61],
      [130.81, 155.56, 196.0],
      [146.83, 174.61, 220.0],
    ],
    arpNotes: FENOMENAL_HOOK,
    leadNotes: FENOMENAL_HOOK,
    wave: 'sawtooth',
    cutoff: 2400,
    resonance: 5.5,
  },
  phunk: {
    bpm: 124,
    bassNotes: [65.41, 65.41, 77.78, 98.0, 58.27, 58.27, 73.42, 87.31],
    chords: [
      [130.81, 155.56, 196.0, 233.08],
      [116.54, 146.83, 174.61, 207.65],
      [103.83, 130.81, 155.56, 196.0],
      [116.54, 146.83, 174.61, 233.08],
    ],
    arpNotes: [261.63, 311.13, 392.0, 466.16, 523.25, 392.0, 311.13, 466.16],
    leadNotes: [523.25, 0, 622.25, 587.33, 523.25, 0, 466.16, 392.0],
    wave: 'sawtooth',
    cutoff: 1600,
    resonance: 4.5,
  },
  trance: {
    bpm: 142,
    bassNotes: [73.42, 146.83, 73.42, 146.83, 65.41, 130.81, 82.41, 164.81],
    chords: [
      [146.83, 174.61, 220.0, 293.66],
      [130.81, 164.81, 196.0, 261.63],
      [116.54, 146.83, 174.61, 233.08],
      [130.81, 164.81, 220.0, 261.63],
    ],
    arpNotes: [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 349.23, 440.0],
    leadNotes: [587.33, 659.25, 698.46, 587.33, 523.25, 587.33, 440.0, 523.25],
    wave: 'sawtooth',
    cutoff: 2600,
    resonance: 5.5,
  },
  metal: {
    bpm: 158,
    bassNotes: [82.41, 82.41, 82.41, 98.0, 87.31, 87.31, 73.42, 82.41],
    chords: [
      [82.41, 123.47, 164.81],
      [87.31, 130.81, 174.61],
      [98.0, 146.83, 196.0],
      [73.42, 110.0, 146.83],
    ],
    arpNotes: [164.81, 196.0, 246.94, 329.63, 293.66, 246.94, 196.0, 164.81],
    leadNotes: [329.63, 349.23, 392.0, 329.63, 440.0, 392.0, 349.23, 329.63],
    wave: 'square',
    cutoff: 3200,
    resonance: 2.5,
  },
  classic: {
    bpm: 136,
    bassNotes: [130.81, 130.81, 174.61, 174.61, 196.0, 196.0, 146.83, 196.0],
    chords: [
      [261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33],
      [293.66, 392.0, 493.88],
    ],
    arpNotes: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 659.25],
    leadNotes: [1046.5, 987.77, 880.0, 783.99, 659.25, 783.99, 880.0, 1046.5],
    wave: 'sine',
    cutoff: 2800,
    resonance: 1.5,
  },
  relax: {
    bpm: 82,
    bassNotes: [130.81, 130.81, 110.0, 110.0, 87.31, 87.31, 98.0, 98.0],
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ],
    arpNotes: [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 523.25],
    leadNotes: [783.99, 0, 659.25, 0, 587.33, 0, 523.25, 0],
    wave: 'sine',
    cutoff: 900,
    resonance: 1.2,
  },
};

export class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private customMusicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private distortionNode: WaveShaperNode | null = null;
  private phonkDriveNode: WaveShaperNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timerId: number | null = null;
  private step = 0;
  private isPlayingMusic = false;
  private isPreviewing = false;
  private previewEndTimer: number | null = null;
  private isPaused = false;

  private style: MusicStyleId = 'undertale';
  private activeCustomTrackId: string | null = null;
  private customBuffers = new Map<string, AudioBuffer>();
  private customSource: AudioBufferSourceNode | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customMediaNode: MediaElementAudioSourceNode | null = null;
  private customObjectUrl: string | null = null;
  private customOffsetSec = 0;
  private customStartedCtxTime = 0;
  private customLoadingToken = 0;

  private masterVolume = 0.85;
  private musicVolume = 0.72;
  private sfxVolume = 0.82;
  private isMuted = false;
  private reverbEnabled = true;

  public ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const activation = (navigator as unknown as { userActivation?: { hasBeenActive: boolean } })
      .userActivation;
    if (activation && !activation.hasBeenActive && !this.ctx) {
      return false;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 16;
      compressor.ratio.value = 6.5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.customMusicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.22;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.24;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1900;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.masterGain);

      // Procedural synth routes to master + optional spatial delay
      this.musicGain.connect(this.masterGain);
      this.musicGain.connect(this.delayNode);
      // Imported user audio routes ONLY dry to masterGain (zero delay/echo!)
      this.customMusicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);

      this.distortionNode = this.ctx.createWaveShaper();
      this.distortionNode.curve = this.makeDistortionCurve(85);
      this.distortionNode.oversample = '2x';
      this.distortionNode.connect(this.musicGain);

      this.phonkDriveNode = this.ctx.createWaveShaper();
      this.phonkDriveNode.curve = this.makeDistortionCurve(42);
      this.phonkDriveNode.oversample = '2x';
      this.phonkDriveNode.connect(this.musicGain);

      const bufSize = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.syncGains();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; ++i) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  public updateConfig(cfg: {
    style: MusicStyleId;
    activeCustomTrackId?: string | null;
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    isMuted: boolean;
    reverbEnabled: boolean;
  }): void {
    const prevCustom = this.activeCustomTrackId;
    this.style = cfg.style;
    if (cfg.activeCustomTrackId !== undefined) {
      this.activeCustomTrackId = cfg.activeCustomTrackId;
    }
    this.masterVolume = cfg.masterVolume;
    this.musicVolume = cfg.musicVolume;
    this.sfxVolume = cfg.sfxVolume;
    this.isMuted = cfg.isMuted;
    this.reverbEnabled = cfg.reverbEnabled;
    this.syncGains();

    if (
      cfg.activeCustomTrackId !== undefined &&
      prevCustom !== this.activeCustomTrackId &&
      this.isPlayingMusic &&
      !this.isPaused
    ) {
      this.isPreviewing = false;
      if (this.previewEndTimer !== null) {
        window.clearTimeout(this.previewEndTimer);
        this.previewEndTimer = null;
      }
      this.customOffsetSec = 0;
      if (this.activeCustomTrackId) {
        if (this.timerId !== null) {
          window.clearTimeout(this.timerId);
          this.timerId = null;
        }
        void this.playCustomBuffer(this.activeCustomTrackId, true);
      } else {
        this.stopCustomSource();
        if (this.timerId === null) {
          this.step = 0;
          this.scheduleNextBeat();
        }
      }
    }
  }

  public evictCustomTrack(trackId: string): void {
    this.customBuffers.delete(trackId);
    if (this.activeCustomTrackId === trackId) {
      this.activeCustomTrackId = null;
      this.stopCustomSource();
      if (this.isPlayingMusic && !this.isPreviewing && !this.isPaused && this.timerId === null) {
        this.step = 0;
        this.scheduleNextBeat();
      }
    }
  }

  private stopCustomSource(invalidatePending = true): void {
    if (invalidatePending) {
      this.customLoadingToken++;
    }
    if (this.customSource) {
      try {
        if (this.ctx && this.customSource.buffer && this.customStartedCtxTime > 0) {
          const elapsed = Math.max(0, this.ctx.currentTime - this.customStartedCtxTime);
          const dur = this.customSource.buffer.duration || 1;
          this.customOffsetSec = (this.customOffsetSec + elapsed) % dur;
        }
        this.customSource.onended = null;
        this.customSource.stop();
        this.customSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.customSource = null;
      this.customStartedCtxTime = 0;
    }
    if (this.customAudioEl) {
      try {
        if (Number.isFinite(this.customAudioEl.currentTime)) {
          this.customOffsetSec = this.customAudioEl.currentTime;
        }
        this.customAudioEl.pause();
        this.customAudioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.customAudioEl = null;
    }
    if (this.customMediaNode) {
      try {
        this.customMediaNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.customMediaNode = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
  }

  private async playCustomFallbackElement(
    data: ArrayBuffer,
    mimeType: string,
    token: number
  ): Promise<boolean> {
    if (!this.ctx || !this.customMusicGain || token !== this.customLoadingToken) return false;
    try {
      const blob = new Blob([data], { type: mimeType || 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      const audioEl = new Audio();
      audioEl.loop = true;
      audioEl.preload = 'auto';
      audioEl.src = url;

      const mediaNode = this.ctx.createMediaElementSource(audioEl);
      mediaNode.connect(this.customMusicGain);

      if (this.customOffsetSec > 0) {
        audioEl.currentTime = this.customOffsetSec;
      }

      this.customObjectUrl = url;
      this.customAudioEl = audioEl;
      this.customMediaNode = mediaNode;
      await audioEl.play();
      return true;
    } catch {
      this.stopCustomSource(false);
      return false;
    }
  }

  private async playCustomBuffer(trackId: string, fallbackToSynthOnFail: boolean): Promise<boolean> {
    if (!this.ensureContext() || !this.ctx || !this.customMusicGain) return false;
    const token = ++this.customLoadingToken;

    try {
      let buffer = this.customBuffers.get(trackId);
      let rawRecord: { data: ArrayBuffer; mimeType: string } | null = null;
      if (!buffer) {
        rawRecord = await getCustomTrackRecord(trackId);
        if (!rawRecord || token !== this.customLoadingToken || !this.ctx) {
          if (fallbackToSynthOnFail && this.isPlayingMusic && this.timerId === null) {
            this.scheduleNextBeat();
          }
          return false;
        }
        try {
          buffer = await this.ctx.decodeAudioData(rawRecord.data.slice(0));
          this.customBuffers.set(trackId, buffer);
        } catch {
          // Codec not handled by decodeAudioData (e.g. certain AAC/MP4/OPUS streams): try HTMLAudioElement
          if (token !== this.customLoadingToken) return false;
          this.stopCustomSource(false);
          const okFallback = await this.playCustomFallbackElement(
            rawRecord.data,
            rawRecord.mimeType,
            token
          );
          if (okFallback) return true;
          throw new Error('Both decodeAudioData and MediaElement fallback failed');
        }
      }

      if (
        token !== this.customLoadingToken ||
        (!this.isPlayingMusic && !this.isPreviewing) ||
        !this.ctx ||
        !this.customMusicGain
      ) {
        return false;
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume().catch(() => {});
      }

      this.stopCustomSource(false);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      // Connect strictly to customMusicGain (dry, zero delay/echo!)
      src.connect(this.customMusicGain);

      const safeOffset = buffer.duration > 0 ? this.customOffsetSec % buffer.duration : 0;
      this.customStartedCtxTime = this.ctx.currentTime;
      src.start(0, safeOffset);
      this.customSource = src;
      return true;
    } catch {
      if (fallbackToSynthOnFail && this.isPlayingMusic && this.timerId === null) {
        this.step = 0;
        this.scheduleNextBeat();
      }
      return false;
    }
  }

  private syncGains(): void {
    if (
      !this.ctx ||
      !this.masterGain ||
      !this.musicGain ||
      !this.customMusicGain ||
      !this.sfxGain ||
      !this.delayFeedback
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.isMuted ? 0 : this.masterVolume;
    const musicTarget = this.isPaused && !this.isPreviewing ? 0 : this.musicVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.03);
    this.customMusicGain.gain.setTargetAtTime(musicTarget, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
    this.delayFeedback.gain.setTargetAtTime(this.reverbEnabled ? 0.24 : 0.0, now, 0.05);
  }

  public startMusic(): void {
    this.isPaused = false;
    this.isPreviewing = false;
    if (this.previewEndTimer !== null) {
      window.clearTimeout(this.previewEndTimer);
      this.previewEndTimer = null;
    }
    this.ensureContext();
    this.syncGains();
    this.customOffsetSec = 0;

    if (this.activeCustomTrackId) {
      this.isPlayingMusic = true;
      if (this.timerId !== null) {
        window.clearTimeout(this.timerId);
        this.timerId = null;
      }
      void this.playCustomBuffer(this.activeCustomTrackId, true);
      return;
    }

    this.stopCustomSource();
    this.isPlayingMusic = true;
    if (this.timerId === null) {
      this.step = 0;
      this.scheduleNextBeat();
    }
  }

  public startPreview(style: MusicStyleId): void {
    this.style = style;
    this.stopCustomSource();
    if (!this.ensureContext()) return;
    this.isPreviewing = true;
    this.syncGains();
    this.step = 0;
    if (!this.isPlayingMusic) {
      this.isPlayingMusic = true;
    }
    if (this.timerId === null) {
      this.scheduleNextBeat();
    }
    if (this.previewEndTimer !== null) window.clearTimeout(this.previewEndTimer);
    this.previewEndTimer = window.setTimeout(() => {
      if (this.isPreviewing) {
        this.stopPreview();
      }
    }, 8000);
  }

  public startCustomPreview(trackId: string): void {
    if (!this.ensureContext()) return;
    this.isPreviewing = true;
    this.syncGains();
    this.customOffsetSec = 0;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    void this.playCustomBuffer(trackId, false);
    if (this.previewEndTimer !== null) window.clearTimeout(this.previewEndTimer);
    this.previewEndTimer = window.setTimeout(() => {
      if (this.isPreviewing) {
        this.stopPreview();
      }
    }, 15000);
  }

  public stopPreview(): void {
    if (this.previewEndTimer !== null) {
      window.clearTimeout(this.previewEndTimer);
      this.previewEndTimer = null;
    }
    const wasPreviewing = this.isPreviewing;
    this.isPreviewing = false;
    if (this.isPaused) {
      // Gameplay is paused behind Options: silence preview and reset offset for clean Resume
      this.stopCustomSource();
      this.customOffsetSec = 0;
      if (this.timerId !== null) {
        window.clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.syncGains();
      return;
    }
    if (wasPreviewing) {
      this.stopMusic();
    }
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    this.isPreviewing = false;
    this.isPaused = false;
    this.customOffsetSec = 0;
    this.stopCustomSource();
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.previewEndTimer !== null) {
      window.clearTimeout(this.previewEndTimer);
      this.previewEndTimer = null;
    }
    this.syncGains();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (!paused) {
      this.isPreviewing = false;
      if (this.previewEndTimer !== null) {
        window.clearTimeout(this.previewEndTimer);
        this.previewEndTimer = null;
      }
    }
    this.syncGains();
    if (paused) {
      this.stopCustomSource();
    } else {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.isPlayingMusic) {
        if (this.activeCustomTrackId) {
          if (this.timerId !== null) {
            window.clearTimeout(this.timerId);
            this.timerId = null;
          }
          if (!this.customSource && !this.customAudioEl) {
            void this.playCustomBuffer(this.activeCustomTrackId, true);
          }
        } else {
          this.stopCustomSource();
          if (this.timerId === null) {
            this.scheduleNextBeat();
          }
        }
      }
    }
  }

  private scheduleNextBeat(): void {
    if (!this.isPlayingMusic) return;
    if (!this.ctx) {
      this.ensureContext();
    }
    if (!this.ctx || this.isPaused || this.isMuted || this.ctx.state !== 'running') {
      this.timerId = window.setTimeout(() => this.scheduleNextBeat(), 180);
      return;
    }

    const preset = TRACK_PRESETS[this.style] || TRACK_PRESETS.undertale;
    const now = this.ctx.currentTime;
    const sixteenth = 60 / preset.bpm / 4;
    const s = this.step % 16;
    const s32 = this.step % 32;
    const bar = Math.floor(this.step / 16);
    const chord = preset.chords[bar % preset.chords.length];
    const bassFreq = preset.bassNotes[Math.floor(s / 2) % preset.bassNotes.length];
    const arpFreq = preset.arpNotes[s % preset.arpNotes.length];
    const leadFreq = preset.leadNotes[Math.floor(s / 2) % preset.leadNotes.length];

    if (this.style === 'undertale') {
      // Energetic chiptune boss battle arrangement
      const utLead = UNDERTALE_LEAD[s32];
      const utBass = UNDERTALE_BASS[s32];
      if (s % 4 === 0) this.playKick(now, 0.50);
      if (s === 4 || s === 12) this.playSnare(now, 0.25);
      if (s % 2 === 1) this.playHiHat(now, 0.08);
      if (utBass > 0) {
        this.playBassNote(now, utBass, sixteenth * 0.9, 'triangle', 1500, 0.22);
      }
      if (utLead > 0) {
        this.playLeadNote(now, utLead, sixteenth * 0.92, 'square', 0.095, false);
        // Octave harmony accent on strong beats
        if (s % 4 === 0) {
          this.playLeadNote(now, utLead * 0.5, sixteenth * 1.4, 'square', 0.045, false);
        }
      }
      // Rapid 8-bit chiptune counter-arpeggio
      if (s % 2 === 0) {
        const chordNote = chord[(this.step / 2) % chord.length] * 2;
        this.playLeadNote(now, chordNote, sixteenth * 0.65, 'square', 0.032, true);
      }
    } else if (this.style === 'batidao') {
      // Brazilian Phonk / No Batidão: Tamborzão kicks + heavy distorted 808 + Memphis Cowbell hook
      const kickHits = s === 0 || s === 3 || s === 6 || s === 10 || s === 12;
      if (kickHits) this.playPhonkKick(now, 0.68);
      if (s === 4 || s === 12) this.playSnare(now, 0.28);
      if (s === 14 || s === 15) this.playSnare(now, 0.14);
      this.playHiHat(now, s % 2 === 0 ? 0.09 : 0.05);

      const subFreq = BATIDAO_808[s32];
      if (subFreq > 0) {
        this.playSub808(now, subFreq, sixteenth * 2.2, 0.34, s32 % 8 === 6);
      }

      const cowbellFreq = BATIDAO_COWBELL[s32];
      if (cowbellFreq > 0) {
        this.playCowbell(now, cowbellFreq, sixteenth * 1.35, 0.16);
      }

      if (s === 0) {
        this.playDetunedPad(now, chord, sixteenth * 6, 'sawtooth', 900, 0.06);
      }
    } else if (this.style === 'fenomenal') {
      // Fenomenal / Funk Automotivo: carioca syncopated groove + formant brass stabs + 808 bounce
      const funkKick = s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || (bar % 2 === 1 && s === 14);
      if (funkKick) this.playPhonkKick(now, 0.66);
      if (s === 4 || s === 12) this.playSnare(now, 0.26);
      if (s % 2 === 1) this.playHiHat(now, 0.1);

      const fBass = FENOMENAL_808[s32];
      if (fBass > 0) {
        this.playSub808(now, fBass, sixteenth * 1.85, 0.32, s32 % 4 === 3);
      }

      const fHook = FENOMENAL_HOOK[s32];
      if (fHook > 0) {
        this.playFormantStab(now, fHook, sixteenth * 1.4, 0.12);
      }
      if (s === 2 || s === 10) {
        this.playCowbell(now, fHook > 0 ? fHook : 622.25, sixteenth * 0.9, 0.09);
      }
    } else if (this.style === 'phunk') {
      if (s === 0 || s === 6) this.playDetunedPad(now, chord, sixteenth * 5.5, 'sawtooth', 1100, 0.08);
      if (s % 4 === 0) this.playKick(now, 0.52);
      if (s === 4 || s === 12) this.playSnare(now, 0.24);
      if (s % 2 === 1) this.playHiHat(now, 0.07);
      if (bassFreq > 0 && (s % 2 === 0 || s === 11)) {
        this.playBassNote(now, bassFreq, sixteenth * 1.4, 'sawtooth', 850, 0.16);
      }
      if (s % 2 === 0) {
        this.playLeadNote(now, arpFreq, sixteenth * 1.2, 'triangle', 0.06, true);
      }
    } else if (this.style === 'trance') {
      if (s === 0 || s === 8) this.playDetunedPad(now, chord, sixteenth * 7.5, 'sawtooth', 2200, 0.09);
      if (s % 4 === 0) this.playKick(now, 0.58);
      if (s === 4 || s === 12) this.playSnare(now, 0.22);
      if (s % 4 === 2) this.playHiHat(now, 0.11);
      if (s % 2 === 1 && bassFreq > 0) {
        this.playBassNote(now, bassFreq, sixteenth * 1.1, 'sawtooth', 1400, 0.18);
      }
      this.playLeadNote(now, arpFreq, sixteenth * 0.85, 'sawtooth', 0.055, true);
      if (s % 4 === 0 && leadFreq > 0) {
        this.playLeadNote(now, leadFreq, sixteenth * 2.5, 'sawtooth', 0.06, true);
      }
    } else if (this.style === 'metal') {
      if (s % 2 === 0) this.playKick(now, 0.55);
      if (s === 4 || s === 12) this.playSnare(now, 0.30);
      if (s % 2 === 0) this.playHiHat(now, 0.08);
      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) {
        this.playDistortedPowerChord(now, chord, sixteenth * 1.6);
      }
      if (s % 2 === 0 && leadFreq > 0) {
        this.playLeadNote(now, leadFreq, sixteenth * 0.9, 'square', 0.06, false);
      }
    } else if (this.style === 'classic') {
      if (s % 4 === 0) this.playKick(now, 0.30);
      if (s === 4 || s === 12) this.playHiHat(now, 0.06);
      if (s === 0) this.playDetunedPad(now, chord, sixteenth * 12, 'triangle', 1600, 0.07);
      this.playLeadNote(now, arpFreq, sixteenth * 1.15, 'sine', 0.08, false);
      if (s % 2 === 0 && leadFreq > 0) {
        this.playLeadNote(now, leadFreq, sixteenth * 1.6, 'triangle', 0.055, true);
      }
    } else {
      if (s === 0) {
        this.playDetunedPad(now, chord, sixteenth * 16, 'sine', 750, 0.09);
        this.playBassNote(now, bassFreq, sixteenth * 12, 'sine', 400, 0.14);
      }
      if (s % 4 === 0 && leadFreq > 0) {
        this.playLeadNote(now, leadFreq, sixteenth * 4.5, 'sine', 0.07, false);
      }
      if (s === 8) {
        this.playLeadNote(now, arpFreq, sixteenth * 3.5, 'sine', 0.05, false);
      }
    }

    this.step++;
    this.timerId = window.setTimeout(() => this.scheduleNextBeat(), sixteenth * 1000);
  }

  private playPhonkKick(time: number, amp = 0.65): void {
    if (!this.ctx || !this.phonkDriveNode) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    osc.connect(gain);
    gain.connect(this.phonkDriveNode);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playSub808(
    time: number,
    freq: number,
    duration: number,
    amp: number,
    glideUp: boolean
  ): void {
    if (!this.ctx || !this.phonkDriveNode || freq <= 0) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    if (glideUp) {
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, time + duration * 0.65);
    }
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.phonkDriveNode);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playCowbell(time: number, freq: number, duration: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 1.5, time);
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    for (const ratio of [1, 1.48]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq * ratio, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
    filter.connect(gain);
    gain.connect(this.musicGain);
  }

  private playFormantStab(time: number, freq: number, duration: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4.5;
    filter.frequency.setValueAtTime(500, time);
    filter.frequency.exponentialRampToValueAtTime(2200, time + duration * 0.55);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    for (const d of [-8, 8]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(d, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
    filter.connect(gain);
    gain.connect(this.musicGain);
  }

  private playDetunedPad(
    time: number,
    freqs: number[],
    duration: number,
    type: OscillatorType,
    cutoff: number,
    amp: number
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.5, time);
    filter.frequency.exponentialRampToValueAtTime(cutoff, time + Math.min(0.15, duration * 0.4));
    filter.connect(this.musicGain);

    const perVoice = amp / Math.max(1, freqs.length);
    for (const f of freqs) {
      for (const detune of [-7, 7]) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, time);
        osc.detune.setValueAtTime(detune, time);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(perVoice * 0.5, time + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.15);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(time);
        osc.stop(time + duration + 0.18);
      }
    }
  }

  private playBassNote(
    time: number,
    freq: number,
    duration: number,
    type: OscillatorType,
    cutoff: number,
    amp: number
  ): void {
    if (!this.ctx || !this.musicGain || freq <= 0) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.Q.value = 4.0;
    filter.frequency.setValueAtTime(cutoff * 1.4, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.35), time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playLeadNote(
    time: number,
    freq: number,
    duration: number,
    type: OscillatorType,
    amp: number,
    detuned: boolean
  ): void {
    if (!this.ctx || !this.musicGain || freq <= 0) return;
    const detunes = detuned ? [-5, 5] : [0];
    for (const d of detunes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      if (d !== 0) osc.detune.setValueAtTime(d, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp / detunes.length, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.08);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + duration + 0.1);
    }
  }

  private playDistortedPowerChord(time: number, freqs: number[], duration: number): void {
    if (!this.ctx || !this.distortionNode) return;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.045, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      osc.connect(gain);
      gain.connect(this.distortionNode);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }

  private playKick(time: number, amp = 0.48): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.11);
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playSnare(time: number, amp = 0.22): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.13);
  }

  private playHiHat(time: number, amp = 0.07): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.05);
  }

  public playSfx(type: SfxType): void {
    if (this.isMuted || this.sfxVolume <= 0 || this.masterVolume <= 0) return;
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state !== 'running') {
      this.ctx
        .resume()
        .then(() => {
          this.emitSfxNow(type);
        })
        .catch(() => {});
      return;
    }
    this.emitSfxNow(type);
  }

  private emitSfxNow(type: SfxType): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    if (this.isMuted || this.sfxVolume <= 0 || this.masterVolume <= 0) return;

    const now = this.ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    if (type === 'hover') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.045);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (type === 'click') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.07);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.085);
    } else if (type === 'pickup') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(1440 * pitchJitter, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (type === 'impact') {
      // Anime/arcade Impact Frame sub-drop + crystalline power chord
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(180, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.35);
      subGain.gain.setValueAtTime(0.42, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.4);

      [523.25, 783.99, 1046.5, 1567.98].forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const t = now + idx * 0.03;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } else if (type === 'powerup' || type === 'powerActivate') {
      const notes = type === 'powerup' ? [523.25, 659.25, 1046.5] : [392.0, 587.33, 783.99];
      notes.forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const t = now + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    } else if (type === 'shieldSave') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === 'archPass') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (type === 'wipeout') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'victory') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const t = now + idx * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.37);
      });
    }
  }

  public playCutsceneSfx(skinId: SkinId): void {
    if (this.isMuted || this.sfxVolume <= 0 || this.masterVolume <= 0) return;
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state !== 'running') {
      this.ctx
        .resume()
        .then(() => this.emitCutsceneSfxNow(skinId))
        .catch(() => {});
      return;
    }
    this.emitCutsceneSfxNow(skinId);
  }

  private emitCutsceneSfxNow(skinId: SkinId): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = skinId === 'omega' ? 'sawtooth' : 'sine';
    sub.frequency.setValueAtTime(skinId === 'omega' ? 240 : 195, now);
    sub.frequency.exponentialRampToValueAtTime(skinId === 'omega' ? 28 : 36, now + 0.36);
    subGain.gain.setValueAtTime(0.45, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.42);

    const skinNotes: Record<SkinId, { freqs: number[]; wave: OscillatorType; step: number }> = {
      prism: { freqs: [523.25, 659.25, 783.99, 1046.5, 1318.5], wave: 'triangle', step: 0.032 },
      sakura: { freqs: [587.33, 698.46, 880.0, 1174.66, 1396.9], wave: 'sine', step: 0.04 },
      solar: { freqs: [220.0, 329.63, 440.0, 659.25, 880.0], wave: 'sawtooth', step: 0.035 },
      aurora: { freqs: [392.0, 493.88, 587.33, 783.99, 987.77], wave: 'sine', step: 0.042 },
      chronos: { freqs: [659.25, 987.77, 1318.5, 1567.98, 1975.5], wave: 'square', step: 0.025 },
      magnetar: { freqs: [196.0, 293.66, 392.0, 587.33, 783.99], wave: 'sawtooth', step: 0.03 },
      zenith: { freqs: [440.0, 554.37, 659.25, 880.0, 1108.7], wave: 'sawtooth', step: 0.024 },
      omega: { freqs: [146.83, 220.0, 311.13, 440.0, 622.25], wave: 'square', step: 0.038 },
      celestial: { freqs: [523.25, 659.25, 783.99, 987.77, 1046.5, 1567.98], wave: 'triangle', step: 0.034 },
    };

    const sig = skinNotes[skinId] || skinNotes.prism;
    sig.freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * sig.step;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = sig.wave;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }
}
