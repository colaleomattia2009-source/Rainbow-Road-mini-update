import { VSyncMode } from '../types';

const STANDARD_REFRESH_TARGETS_MS = [
  1000 / 60,   // 16.667ms (60Hz)
  1000 / 75,   // 13.333ms (75Hz)
  1000 / 90,   // 11.111ms (90Hz)
  1000 / 120,  // 8.333ms  (120Hz)
  1000 / 144,  // 6.944ms  (144Hz)
  1000 / 165,  // 6.061ms  (165Hz)
  1000 / 240,  // 4.167ms  (240Hz)
];

/**
 * Snaps an observed minimum/steady rAF frame interval (ms) to the nearest
 * standard display refresh target so V-Sync adapts smoothly to 60Hz, 120Hz, 144Hz, etc.
 */
export function detectTargetFrameMs(observedMs: number): number {
  const clamped = Math.max(3.8, Math.min(22, observedMs));
  let bestTarget = STANDARD_REFRESH_TARGETS_MS[0];
  let bestDiff = Math.abs(clamped - bestTarget);
  for (let i = 1; i < STANDARD_REFRESH_TARGETS_MS.length; i++) {
    const diff = Math.abs(clamped - STANDARD_REFRESH_TARGETS_MS[i]);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestTarget = STANDARD_REFRESH_TARGETS_MS[i];
    }
  }
  return bestTarget;
}

/**
 * Pure decision helper for Adaptive V-Sync:
 * enters a lightweight low-latency recovery window when a frame hitch exceeds the
 * display budget, and locks cleanly back to V-Sync cadence once frame times stabilize.
 * Never switches away from requestAnimationFrame (prevents WebGL GPU command-queue stalls).
 */
export function computeNextAdaptiveRecoveryFrames(
  currentRecoveryFrames: number,
  rawDtSec: number,
  smoothedFrameMs: number,
  targetFrameMs: number
): number {
  const rawMs = rawDtSec * 1000;
  if (rawMs > targetFrameMs * 1.2 || smoothedFrameMs > targetFrameMs * 1.1) {
    return Math.max(currentRecoveryFrames, 6);
  }
  if (currentRecoveryFrames > 0 && smoothedFrameMs <= targetFrameMs * 1.02) {
    return currentRecoveryFrames - 1;
  }
  return currentRecoveryFrames;
}

/**
 * Computes the effective simulation delta time (seconds):
 * - 'on' (and steady 'adaptive'): stabilizes minor rAF callback timestamp jitter toward
 *   the calibrated monitor refresh step (1x or 2x targetFrameMs) for tear-free motion.
 * - 'off' (Low-Latency) & 'adaptive' during hitch recovery: passes raw clamped delta
 *   directly with zero smoothing lag.
 */
export function computeEffectiveDelta(
  rawDtSec: number,
  vsyncMode: VSyncMode,
  targetFrameMs: number,
  recoveryFrames: number
): number {
  const clampedDt = Math.min(Math.max(rawDtSec, 0.001), 0.05);
  if (vsyncMode === 'off' || (vsyncMode === 'adaptive' && recoveryFrames > 0)) {
    return clampedDt;
  }

  const targetSec = targetFrameMs / 1000;
  if (Math.abs(clampedDt - targetSec) <= targetSec * 0.18) {
    return targetSec;
  }
  const doubleSec = targetSec * 2;
  if (doubleSec <= 0.05 && Math.abs(clampedDt - doubleSec) <= targetSec * 0.2) {
    return doubleSec;
  }
  return clampedDt;
}

export interface FrameScheduleHandle {
  kind: 'raf' | 'timeout';
  id: number;
}

export interface FrameStepResult {
  dt: number;
  fps: number;
  isRecovering: boolean;
}

/**
 * Zero-GC monitor-aware FramePacer supporting V-Sync ON, OFF, and ADAPTIVE
 * strictly aligned to compositor presentation (rAF / SoftwareGL afterDraw)
 * so WebGL command buffers never stall or starve UI/input events.
 */
export class FramePacer {
  private activeHandle: FrameScheduleHandle = { kind: 'raf', id: 0 };

  private targetFrameMs = 1000 / 60;
  private minSteadyFrameMs = 16.667;
  private steadySampleCount = 0;
  private smoothedFrameMs = 16.667;
  private adaptiveRecoveryFrames = 0;

  private fpsSamples = 0;
  private fpsAccum = 0;
  public currentFps = 60;

  constructor(_isSoftwareGl: boolean) {}

  public resetVsyncState(): void {
    this.adaptiveRecoveryFrames = 0;
    this.smoothedFrameMs = this.targetFrameMs;
  }

  public getParticleBudgetScale(vsyncMode: VSyncMode): number {
    if (vsyncMode === 'off') return 0.65;
    if (vsyncMode === 'adaptive' && this.adaptiveRecoveryFrames > 0) return 0.6;
    return 1.0;
  }

  public stepFrame(
    rawDtSec: number,
    fromRaf: boolean,
    vsyncMode: VSyncMode
  ): FrameStepResult {
    this.fpsSamples++;
    this.fpsAccum += Math.max(rawDtSec, 0.0001);
    if (this.fpsAccum >= 0.4) {
      this.currentFps = Math.max(1, Math.round(this.fpsSamples / this.fpsAccum));
      this.fpsSamples = 0;
      this.fpsAccum = 0;
    }

    const frameMs = Math.min(80, Math.max(2, rawDtSec * 1000));
    this.smoothedFrameMs = this.smoothedFrameMs * 0.85 + frameMs * 0.15;

    // Calibrate actual display refresh rate from steady rAF ticks
    if (fromRaf && frameMs >= 3.8 && frameMs <= 20.5) {
      this.minSteadyFrameMs = Math.min(this.minSteadyFrameMs, frameMs);
      this.steadySampleCount++;
      if (this.steadySampleCount >= 24) {
        this.targetFrameMs = detectTargetFrameMs(this.minSteadyFrameMs);
        this.minSteadyFrameMs = 20.5;
        this.steadySampleCount = 0;
      }
    }

    if (vsyncMode === 'adaptive') {
      this.adaptiveRecoveryFrames = computeNextAdaptiveRecoveryFrames(
        this.adaptiveRecoveryFrames,
        rawDtSec,
        this.smoothedFrameMs,
        this.targetFrameMs
      );
    } else {
      this.adaptiveRecoveryFrames = 0;
    }

    const dt = computeEffectiveDelta(
      rawDtSec,
      vsyncMode,
      this.targetFrameMs,
      this.adaptiveRecoveryFrames
    );

    return {
      dt,
      fps: this.currentFps,
      isRecovering: vsyncMode === 'adaptive' && this.adaptiveRecoveryFrames > 0,
    };
  }

  public scheduleNext(
    tick: () => void,
    isSoftwareGl: boolean,
    afterDrawFn: (cb: () => void) => void
  ): { fromRaf: boolean } {
    if (isSoftwareGl) {
      this.activeHandle = { kind: 'timeout', id: 0 };
      afterDrawFn(tick);
      return { fromRaf: false };
    }

    if (typeof document !== 'undefined' && document.hidden) {
      this.activeHandle = {
        kind: 'timeout',
        id: window.setTimeout(tick, 50),
      };
      return { fromRaf: false };
    }

    this.activeHandle = {
      kind: 'raf',
      id: window.requestAnimationFrame(tick),
    };
    return { fromRaf: true };
  }

  public trackExternalTimeout(timeoutId: number): void {
    this.activeHandle = { kind: 'timeout', id: timeoutId };
  }

  public dispose(): void {
    if (this.activeHandle.kind === 'timeout' && this.activeHandle.id) {
      window.clearTimeout(this.activeHandle.id);
    } else if (this.activeHandle.kind === 'raf' && this.activeHandle.id) {
      window.cancelAnimationFrame(this.activeHandle.id);
    }
    this.activeHandle = { kind: 'raf', id: 0 };
  }
}
