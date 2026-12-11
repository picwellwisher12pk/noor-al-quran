import { TasbeehSoundMode } from "@/types/duas";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a subtle offline synthesized tone for Tasbeeh taps and cycle completions.
 */
export function playTasbeehTone(mode: TasbeehSoundMode, isCycleComplete = false): void {
  if (mode === "off") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (isCycleComplete) {
      // Gentle two-note ascending chime
      const freqs = [528, 660];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.24);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (mode === "click") {
      // Soft wooden bead click
      osc.type = "triangle";
      osc.frequency.setValueAtTime(820, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.025);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } else {
      // Gentle sine chime
      osc.type = "sine";
      osc.frequency.setValueAtTime(528, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    }
  } catch {
    // Ignore audio context errors on restricted environments
  }
}

interface NaqAndroidBridge {
  vibrate?: (durationMs: number) => boolean;
}

/**
 * Triggers haptic vibration on supported mobile devices (native Android bridge first, then Web Vibration API).
 */
export function triggerTasbeehHaptic(enabled: boolean, isCycleComplete = false): void {
  if (!enabled || typeof window === "undefined") return;

  try {
    const androidBridge = (window as unknown as { __NAQ_ANDROID__?: NaqAndroidBridge }).__NAQ_ANDROID__;
    if (androidBridge && typeof androidBridge.vibrate === "function") {
      if (isCycleComplete) {
        androidBridge.vibrate(60);
        setTimeout(() => {
          try {
            androidBridge.vibrate?.(80);
          } catch {
            // Ignore secondary pulse error
          }
        }, 110);
      } else {
        androidBridge.vibrate(30);
      }
      return;
    }
  } catch {
    // Fall through to Web Vibration API
  }

  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(isCycleComplete ? [45, 55, 65] : 30);
  } catch {
    // Ignore vibration errors
  }
}
