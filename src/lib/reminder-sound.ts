export const REMINDERS_CHANGED_EVENT = "argus:reminders-changed";
export const REMINDER_FIRED_EVENT = "argus:reminder-fired";

let audioContext: AudioContext | null = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new Ctx();
  }
  return audioContext;
}

function playTone(ctx: AudioContext, frequency: number, start: number, duration: number) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

/** Browsers block timer-based audio until the user has interacted. Call this from a click. */
export function unlockReminderSound() {
  const ctx = getAudioContext();
  if (ctx?.state === "suspended") void ctx.resume();
}

export function installReminderSoundUnlock() {
  const unlock = () => {
    unlockReminderSound();
    const ctx = getAudioContext();
    if (ctx?.state === "running") {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    }
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

export async function playReminderChime() {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  if (ctx.state !== "running") return false;

  const t = ctx.currentTime;
  playTone(ctx, 880, t, 0.22);
  playTone(ctx, 1174, t + 0.2, 0.35);
  playTone(ctx, 880, t + 0.7, 0.22);
  playTone(ctx, 1174, t + 0.9, 0.45);
  return true;
}

export function notifyRemindersChanged() {
  window.dispatchEvent(new Event(REMINDERS_CHANGED_EVENT));
}

export function notifyReminderFired(id: string, title: string) {
  window.dispatchEvent(new CustomEvent(REMINDER_FIRED_EVENT, { detail: { id, title } }));
}
