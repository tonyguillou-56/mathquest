import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  playChestOpened,
  playCorrect,
  playDailyQuestCompleted,
  playIncorrect,
  playLevelUp,
  playLighthouseLit,
  playRewardUnlocked,
  playStarEarned,
  playStreakMilestone,
  playTap,
  resetAudioContextForTests,
} from '../sound';

interface FakeOscillator {
  type: OscillatorType;
  frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
  connect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

interface FakeGain {
  gain: {
    setValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
}

function createFakeAudioEnv(state: AudioContextState = 'running') {
  const oscillators: FakeOscillator[] = [];
  const gains: FakeGain[] = [];
  const resume = vi.fn().mockResolvedValue(undefined);

  class MockAudioContext {
    currentTime = 1.5;
    state = state;
    destination = {};
    resume = resume;

    createOscillator() {
      const osc: FakeOscillator = {
        type: 'sine',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    }

    createGain() {
      const gain: FakeGain = {
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
      gains.push(gain);
      return gain;
    }
  }

  return { MockAudioContext, oscillators, gains, resume };
}

describe('sound (WebAudio)', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    resetAudioContextForTests();
  });

  afterEach(() => {
    resetAudioContextForTests();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: Window }).window;
    } else {
      globalThis.window = originalWindow;
    }
    vi.restoreAllMocks();
  });

  it('ne joue aucun oscillateur lorsque le son est coupé (enabled = false)', () => {
    const env = createFakeAudioEnv();
    globalThis.window = { AudioContext: env.MockAudioContext } as unknown as Window & typeof globalThis;

    playTap(false);
    playCorrect(false);
    playIncorrect(false);
    playStreakMilestone(false, 10);
    playStarEarned(false, 3);
    playChestOpened(false);
    playLighthouseLit(false);
    playLevelUp(false);
    playDailyQuestCompleted(false);
    playRewardUnlocked(false);

    expect(env.oscillators).toHaveLength(0);
    expect(env.gains).toHaveLength(0);
  });

  it('ne lève aucune erreur si window ou AudioContext est absent', () => {
    delete (globalThis as { window?: Window }).window;
    expect(() => {
      playStarEarned(true, 2);
      playChestOpened(true);
      playLighthouseLit(true);
      playLevelUp(true);
      playDailyQuestCompleted(true);
      playRewardUnlocked(true);
    }).not.toThrow();

    globalThis.window = {} as unknown as Window & typeof globalThis;
    expect(() => {
      playStarEarned(true, 1);
      playChestOpened(true);
    }).not.toThrow();
  });

  it('relance AudioContext.resume() lorsqu’il est suspendu', () => {
    const env = createFakeAudioEnv('suspended');
    globalThis.window = { AudioContext: env.MockAudioContext } as unknown as Window & typeof globalThis;

    playCorrect(true);
    expect(env.resume).toHaveBeenCalledTimes(1);
    expect(env.oscillators.length).toBeGreaterThan(0);
  });

  it('programme un arpège progressif pour playStarEarned selon le niveau d’étoile', () => {
    const env = createFakeAudioEnv();
    globalThis.window = { AudioContext: env.MockAudioContext } as unknown as Window & typeof globalThis;

    playStarEarned(true, 1);
    const star1Count = env.oscillators.length;
    expect(star1Count).toBe(4);

    env.oscillators.length = 0;
    playStarEarned(true, 2);
    const star2Count = env.oscillators.length;
    expect(star2Count).toBe(5);

    env.oscillators.length = 0;
    playStarEarned(true, 3);
    const star3Count = env.oscillators.length;
    expect(star3Count).toBeGreaterThan(star1Count);
    expect(star3Count).toBe(6);

    for (const osc of env.oscillators) {
      expect(osc.start).toHaveBeenCalledTimes(1);
      expect(osc.stop).toHaveBeenCalledTimes(1);
    }
  });

  it('programme des jingles distincts pour coffre, phare, niveau, quête et récompense', () => {
    const cases: Array<[string, () => void, number]> = [
      ['playChestOpened', () => playChestOpened(true), 6],
      ['playLighthouseLit', () => playLighthouseLit(true), 9],
      ['playLevelUp', () => playLevelUp(true), 7],
      ['playDailyQuestCompleted', () => playDailyQuestCompleted(true), 4],
      ['playRewardUnlocked', () => playRewardUnlocked(true), 3],
    ];

    for (const [, fn, expectedNotes] of cases) {
      resetAudioContextForTests();
      const env = createFakeAudioEnv();
      globalThis.window = { AudioContext: env.MockAudioContext } as unknown as Window & typeof globalThis;

      fn();
      expect(env.oscillators).toHaveLength(expectedNotes);
      expect(env.gains).toHaveLength(expectedNotes);
      for (const osc of env.oscillators) {
        expect(osc.frequency.setValueAtTime).toHaveBeenCalledTimes(1);
        expect(osc.start).toHaveBeenCalledTimes(1);
        expect(osc.stop).toHaveBeenCalledTimes(1);
      }
    }
  });
});
