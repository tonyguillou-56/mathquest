let sharedAudioCtx: AudioContext | null = null;

interface SoundNote {
  freq: number;
  offset: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
}

export function resetAudioContextForTests(): void {
  sharedAudioCtx = null;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playSequence(ctx: AudioContext, notes: readonly SoundNote[]): void {
  for (const note of notes) {
    playTone(ctx, note.freq, note.offset, note.duration, note.gain, note.type ?? 'sine');
  }
}

export function playTap(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 520, 0, 0.04, 0.025, 'triangle');
}

export function playCorrect(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.14, 0.07, 'sine');
  playTone(ctx, 659.25, 0.08, 0.22, 0.08, 'sine');
}

export function playStreakMilestone(enabled: boolean, streak: number): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = streak >= 10 ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    playTone(ctx, freq, idx * 0.075, 0.24, 0.085, 'sine');
  });
}

export function playIncorrect(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 310, 0, 0.16, 0.055, 'triangle');
  playTone(ctx, 255, 0.1, 0.2, 0.045, 'triangle');
}

export function playStarEarned(enabled: boolean, starLevel: 0 | 1 | 2 | 3 = 1): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (starLevel <= 1) {
    playSequence(ctx, [
      { freq: 523.25, offset: 0, duration: 0.16, gain: 0.06, type: 'triangle' },
      { freq: 659.25, offset: 0.075, duration: 0.18, gain: 0.065, type: 'sine' },
      { freq: 783.99, offset: 0.15, duration: 0.22, gain: 0.075, type: 'sine' },
      { freq: 1046.5, offset: 0.23, duration: 0.28, gain: 0.05, type: 'sine' },
    ]);
    return;
  }

  if (starLevel === 2) {
    playSequence(ctx, [
      { freq: 523.25, offset: 0, duration: 0.15, gain: 0.06, type: 'triangle' },
      { freq: 659.25, offset: 0.07, duration: 0.17, gain: 0.065, type: 'sine' },
      { freq: 783.99, offset: 0.14, duration: 0.2, gain: 0.075, type: 'sine' },
      { freq: 1046.5, offset: 0.21, duration: 0.3, gain: 0.08, type: 'sine' },
      { freq: 1318.51, offset: 0.28, duration: 0.26, gain: 0.045, type: 'sine' },
    ]);
    return;
  }

  playSequence(ctx, [
    { freq: 523.25, offset: 0, duration: 0.14, gain: 0.06, type: 'triangle' },
    { freq: 659.25, offset: 0.065, duration: 0.16, gain: 0.065, type: 'sine' },
    { freq: 783.99, offset: 0.13, duration: 0.18, gain: 0.07, type: 'sine' },
    { freq: 987.77, offset: 0.195, duration: 0.2, gain: 0.075, type: 'sine' },
    { freq: 1046.5, offset: 0.26, duration: 0.32, gain: 0.085, type: 'sine' },
    { freq: 1567.98, offset: 0.33, duration: 0.3, gain: 0.045, type: 'sine' },
  ]);
}

export function playChestOpened(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playSequence(ctx, [
    { freq: 392, offset: 0, duration: 0.16, gain: 0.065, type: 'triangle' },
    { freq: 493.88, offset: 0.085, duration: 0.18, gain: 0.07, type: 'triangle' },
    { freq: 587.33, offset: 0.17, duration: 0.18, gain: 0.07, type: 'sine' },
    { freq: 783.99, offset: 0.24, duration: 0.2, gain: 0.075, type: 'sine' },
    { freq: 987.77, offset: 0.31, duration: 0.24, gain: 0.075, type: 'sine' },
    { freq: 1174.66, offset: 0.38, duration: 0.34, gain: 0.08, type: 'sine' },
  ]);
}

export function playLighthouseLit(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playSequence(ctx, [
    { freq: 261.63, offset: 0, duration: 0.2, gain: 0.055, type: 'triangle' },
    { freq: 392, offset: 0.09, duration: 0.2, gain: 0.06, type: 'triangle' },
    { freq: 523.25, offset: 0.18, duration: 0.18, gain: 0.07, type: 'sine' },
    { freq: 659.25, offset: 0.26, duration: 0.18, gain: 0.075, type: 'sine' },
    { freq: 783.99, offset: 0.34, duration: 0.2, gain: 0.08, type: 'sine' },
    { freq: 1046.5, offset: 0.42, duration: 0.34, gain: 0.085, type: 'sine' },
    { freq: 659.25, offset: 0.52, duration: 0.42, gain: 0.045, type: 'sine' },
    { freq: 783.99, offset: 0.52, duration: 0.42, gain: 0.045, type: 'sine' },
    { freq: 1046.5, offset: 0.52, duration: 0.46, gain: 0.065, type: 'sine' },
  ]);
}

export function playLevelUp(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playSequence(ctx, [
    { freq: 392, offset: 0, duration: 0.14, gain: 0.06, type: 'triangle' },
    { freq: 523.25, offset: 0.075, duration: 0.16, gain: 0.065, type: 'sine' },
    { freq: 659.25, offset: 0.15, duration: 0.18, gain: 0.07, type: 'sine' },
    { freq: 783.99, offset: 0.225, duration: 0.2, gain: 0.075, type: 'sine' },
    { freq: 1046.5, offset: 0.3, duration: 0.34, gain: 0.085, type: 'sine' },
    { freq: 659.25, offset: 0.38, duration: 0.36, gain: 0.045, type: 'sine' },
    { freq: 1046.5, offset: 0.38, duration: 0.38, gain: 0.065, type: 'sine' },
  ]);
}

export function playDailyQuestCompleted(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playSequence(ctx, [
    { freq: 587.33, offset: 0, duration: 0.15, gain: 0.065, type: 'sine' },
    { freq: 739.99, offset: 0.08, duration: 0.17, gain: 0.07, type: 'sine' },
    { freq: 880, offset: 0.16, duration: 0.2, gain: 0.075, type: 'sine' },
    { freq: 1174.66, offset: 0.24, duration: 0.34, gain: 0.08, type: 'sine' },
  ]);
}

export function playRewardUnlocked(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playSequence(ctx, [
    { freq: 659.25, offset: 0, duration: 0.14, gain: 0.06, type: 'sine' },
    { freq: 830.61, offset: 0.075, duration: 0.16, gain: 0.065, type: 'sine' },
    { freq: 987.77, offset: 0.15, duration: 0.26, gain: 0.075, type: 'sine' },
  ]);
}
