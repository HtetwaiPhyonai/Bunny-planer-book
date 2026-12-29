import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'mochi-paper-sfx-v1';

interface PaperSfxState {
  enabled: boolean;
}

function loadEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

class PaperAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private lastDragRustleAt = 0;
  private enabled: boolean = loadEnabled();
  private state: PaperSfxState = { enabled: this.enabled };
  private listeners = new Set<() => void>();

  getSnapshot = (): PaperSfxState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  setEnabled = (next: boolean) => {
    if (this.enabled === next) return;
    this.enabled = next;
    this.state = { enabled: next };
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
    this.listeners.forEach((l) => l());
    if (next) {
      // Soft tactile confirmation click when unmuting paper sound
      this.playPaperClick(0.8);
    }
  };

  toggleEnabled = () => {
    this.setEnabled(!this.enabled);
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.enabled) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureBuffers(ctx: AudioContext) {
    if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
      const length = Math.floor(ctx.sampleRate * 1.2);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (!this.pinkBuffer || this.pinkBuffer.sampleRate !== ctx.sampleRate) {
      const length = Math.floor(ctx.sampleRate * 1.6);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095));
        b6 = white * 0.115926;
      }
      this.pinkBuffer = buffer;
    }
  }

  /**
   * Crisp, warm tactile finger-on-paper click when tapping or grabbing a page edge.
   */
  playPaperClick = (intensity = 1) => {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuffers(ctx);
    if (!this.noiseBuffer) return;

    const now = ctx.currentTime;
    const scale = Math.max(0.25, Math.min(1.2, intensity));
    const jitter = 0.92 + Math.random() * 0.16;

    // 1. Crisp paper-edge micro-snap
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2450 * jitter, now);
    bp.frequency.exponentialRampToValueAtTime(1180 * jitter, now + 0.028);
    bp.Q.setValueAtTime(2.6, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16 * scale, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);

    const offset = Math.random() * 0.8;
    src.start(now, offset, 0.045);

    // 2. Soft cardstock tap body
    const osc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(86 * jitter, now + 0.032);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.085 * scale, now + 0.0025);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);

    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      g.disconnect();
    };
    osc.onended = () => {
      osc.disconnect();
      bodyGain.disconnect();
    };
  };

  /**
   * Layered realistic cotton-paper sliding & settle sound synchronized to a page turn.
   */
  playPaperSlide = (direction: 'next' | 'prev', durationMs = 460, fromProgress = 0) => {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuffers(ctx);
    if (!this.noiseBuffer || !this.pinkBuffer) return;

    const now = ctx.currentTime;
    const dur = Math.max(0.22, Math.min(0.85, durationMs / 1000));
    const rem = Math.max(0.35, 1 - fromProgress * 0.55);
    const dirPitch = direction === 'next' ? 1.04 : 0.94;
    const jitter = 0.94 + Math.random() * 0.12;

    // Layer 1: Warm paper body swoosh (pink noise through sweeping bandpass)
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = this.pinkBuffer;

    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'bandpass';
    bodyFilter.Q.setValueAtTime(1.15, now);
    bodyFilter.frequency.setValueAtTime(760 * dirPitch * jitter, now);
    bodyFilter.frequency.exponentialRampToValueAtTime(2150 * dirPitch * jitter, now + dur * 0.42);
    bodyFilter.frequency.exponentialRampToValueAtTime(640 * dirPitch * jitter, now + dur * 0.95);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.24 * rem, now + dur * 0.16);
    bodyGain.gain.linearRampToValueAtTime(0.30 * rem, now + dur * 0.44);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.94);

    bodySrc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodySrc.start(now, Math.random() * 0.55, dur + 0.04);

    // Layer 2: Crisp cotton-fiber grain whisper (higher white noise with flutter dip)
    const fiberSrc = ctx.createBufferSource();
    fiberSrc.buffer = this.noiseBuffer;

    const fiberFilter = ctx.createBiquadFilter();
    fiberFilter.type = 'bandpass';
    fiberFilter.Q.setValueAtTime(1.9, now);
    fiberFilter.frequency.setValueAtTime(3400 * dirPitch * jitter, now);
    fiberFilter.frequency.exponentialRampToValueAtTime(5100 * dirPitch * jitter, now + dur * 0.36);
    fiberFilter.frequency.exponentialRampToValueAtTime(2300 * dirPitch * jitter, now + dur * 0.88);

    const fiberGain = ctx.createGain();
    fiberGain.gain.setValueAtTime(0.0001, now);
    fiberGain.gain.linearRampToValueAtTime(0.085 * rem, now + dur * 0.12);
    fiberGain.gain.linearRampToValueAtTime(0.045 * rem, now + dur * 0.34);
    fiberGain.gain.linearRampToValueAtTime(0.115 * rem, now + dur * 0.54);
    fiberGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.88);

    fiberSrc.connect(fiberFilter);
    fiberFilter.connect(fiberGain);
    fiberGain.connect(ctx.destination);
    fiberSrc.start(now, Math.random() * 0.35, dur + 0.03);

    // Layer 3: Soft paper-landing click/pat as the page finishes turning onto the stack
    const settleAt = now + dur * 0.82;
    const settleOsc = ctx.createOscillator();
    const settleBodyGain = ctx.createGain();
    settleOsc.type = 'sine';
    settleOsc.frequency.setValueAtTime(165 * jitter, settleAt);
    settleOsc.frequency.exponentialRampToValueAtTime(72 * jitter, settleAt + 0.045);

    settleBodyGain.gain.setValueAtTime(0.0001, settleAt);
    settleBodyGain.gain.linearRampToValueAtTime(0.06 * rem, settleAt + 0.006);
    settleBodyGain.gain.exponentialRampToValueAtTime(0.0001, settleAt + 0.055);

    settleOsc.connect(settleBodyGain);
    settleBodyGain.connect(ctx.destination);
    settleOsc.start(settleAt);
    settleOsc.stop(settleAt + 0.065);

    const settleClickSrc = ctx.createBufferSource();
    settleClickSrc.buffer = this.noiseBuffer;
    const settleHp = ctx.createBiquadFilter();
    settleHp.type = 'bandpass';
    settleHp.frequency.setValueAtTime(1850 * jitter, settleAt);
    settleHp.Q.setValueAtTime(2.0, settleAt);
    const settleClickGain = ctx.createGain();
    settleClickGain.gain.setValueAtTime(0.0001, settleAt);
    settleClickGain.gain.linearRampToValueAtTime(0.055 * rem, settleAt + 0.004);
    settleClickGain.gain.exponentialRampToValueAtTime(0.0001, settleAt + 0.035);

    settleClickSrc.connect(settleHp);
    settleHp.connect(settleClickGain);
    settleClickGain.connect(ctx.destination);
    settleClickSrc.start(settleAt, Math.random() * 0.7, 0.045);

    bodySrc.onended = () => {
      bodySrc.disconnect();
      bodyFilter.disconnect();
      bodyGain.disconnect();
    };
    fiberSrc.onended = () => {
      fiberSrc.disconnect();
      fiberFilter.disconnect();
      fiberGain.disconnect();
    };
    settleOsc.onended = () => {
      settleOsc.disconnect();
      settleBodyGain.disconnect();
    };
    settleClickSrc.onended = () => {
      settleClickSrc.disconnect();
      settleHp.disconnect();
      settleClickGain.disconnect();
    };
  };

  /**
   * Subtle continuous paper-brushing rustle throttled to drag speed when pulling a sheet by hand.
   */
  playDragRustle = (velocityAbs: number, progress: number) => {
    const nowMs = performance.now();
    if (nowMs - this.lastDragRustleAt < 58) return;
    if (velocityAbs < 0.006) return;
    this.lastDragRustleAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuffers(ctx);
    if (!this.pinkBuffer) return;

    const now = ctx.currentTime;
    const speed = Math.max(0.15, Math.min(1, velocityAbs * 14));
    const liftFreq = 900 + Math.sin(progress * Math.PI) * 1800 + speed * 900;

    const src = ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(liftFreq, now);
    bp.Q.setValueAtTime(1.5, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065 * speed, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 1.1, 0.085);

    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      g.disconnect();
    };
  };

  /**
   * Gentle soft drop-back sound when a partially dragged page springs back flat.
   */
  playPaperSettleBack = () => {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuffers(ctx);
    if (!this.pinkBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    bp.Q.setValueAtTime(1.2, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 0.9, 0.2);

    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      g.disconnect();
    };
  };

  /**
   * Warm cloth-bound hardcover open/close thud with a light inner-page flutter.
   */
  playBookCover = (opening: boolean) => {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuffers(ctx);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 112 : 148, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 58 : 66, now + 0.095);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(opening ? 0.12 : 0.16, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };

    if (opening && this.pinkBuffer) {
      const flutter = ctx.createBufferSource();
      flutter.buffer = this.pinkBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(860, now + 0.02);
      bp.frequency.exponentialRampToValueAtTime(1950, now + 0.22);
      bp.Q.setValueAtTime(1.2, now + 0.02);
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.0001, now + 0.02);
      fg.gain.linearRampToValueAtTime(0.14, now + 0.08);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      flutter.connect(bp);
      bp.connect(fg);
      fg.connect(ctx.destination);
      flutter.start(now + 0.02, Math.random() * 0.8, 0.3);
      flutter.onended = () => {
        flutter.disconnect();
        bp.disconnect();
        fg.disconnect();
      };
    }
  };

  /**
   * Satisfying bouncy pop and adhesive snap sound when placing a sticker onto the page.
   */
  playStickerPop = () => {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureBuffers(ctx);
    if (!this.noiseBuffer) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.1);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.Q.setValueAtTime(3.0, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.12, now + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.05);

    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      ng.disconnect();
    };
  };
}

export const paperAudio = new PaperAudioEngine();

export function usePaperSfx() {
  const state = useSyncExternalStore(
    paperAudio.subscribe,
    paperAudio.getSnapshot,
    paperAudio.getSnapshot
  );

  return {
    paperSfxEnabled: state.enabled,
    togglePaperSfx: paperAudio.toggleEnabled,
    setPaperSfxEnabled: paperAudio.setEnabled,
  };
}
