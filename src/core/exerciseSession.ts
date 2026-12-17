import type { Difficulty, Exercise, MathModule } from './types';

export const DEFAULT_MAX_GENERATION_ATTEMPTS = 10;
export const DEFAULT_MAX_SEEN_HISTORY = 30;

function safeSerialize(value: unknown): string {
  if (value === undefined) return '';
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return String(value);
  }
}

/**
 * Empreinte structurelle d'un énoncé, indépendante de son `exercise.id` unique.
 * Inclut la consigne, le contenu, le visuel éventuel et les configurations de repère.
 */
export function getExerciseFingerprint(exercise: Exercise): string {
  const instruction = exercise.prompt.instruction.trim().toLowerCase().replace(/\s+/g, ' ');
  const contentValue = exercise.prompt.content.value.trim().replace(/\s+/g, ' ');
  const visualPart = exercise.prompt.visual ? safeSerialize(exercise.prompt.visual) : '';
  const numberLinePart = exercise.inputConfig?.numberLine
    ? safeSerialize(exercise.inputConfig.numberLine)
    : '';
  const gridPart = exercise.inputConfig?.cartesianGrid
    ? safeSerialize(exercise.inputConfig.cartesianGrid)
    : '';

  return [
    exercise.moduleId,
    exercise.skillTag,
    instruction,
    exercise.prompt.content.kind,
    contentValue,
    visualPart,
    numberLinePart,
    gridPart,
  ].join('|');
}

export function recordSeenFingerprint(
  seen: Set<string>,
  fingerprint: string,
  maxHistory: number = DEFAULT_MAX_SEEN_HISTORY,
): void {
  if (seen.has(fingerprint)) {
    seen.delete(fingerprint);
  }
  seen.add(fingerprint);
  while (seen.size > Math.max(1, maxHistory)) {
    const oldest = seen.values().next().value;
    if (oldest === undefined) break;
    seen.delete(oldest);
  }
}

export interface UniqueExerciseOptions {
  maxAttempts?: number;
  avoidSameSkillTwiceInRow?: boolean;
  lastSkillTag?: string;
  maxHistory?: number;
}

/**
 * Tire un exercice en évitant les doublons déjà vus pendant la session
 * (et, sur la première moitié des essais, en évitant de répéter deux fois de suite la même compétence).
 */
export function generateUniqueExercise(
  generator: () => Exercise,
  seenFingerprints: Set<string>,
  options?: UniqueExerciseOptions,
): Exercise {
  const maxAttempts = Math.max(1, options?.maxAttempts ?? DEFAULT_MAX_GENERATION_ATTEMPTS);
  const maxHistory = Math.max(1, options?.maxHistory ?? DEFAULT_MAX_SEEN_HISTORY);
  const avoidSameSkill = Boolean(options?.avoidSameSkillTwiceInRow && options?.lastSkillTag);
  const diversityThreshold = Math.floor(maxAttempts / 2);

  let nonDuplicateFallback: Exercise | null = null;
  let lastCandidate: Exercise | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = generator();
    lastCandidate = candidate;
    const fp = getExerciseFingerprint(candidate);

    if (!seenFingerprints.has(fp)) {
      if (
        avoidSameSkill &&
        candidate.skillTag === options?.lastSkillTag &&
        attempt < diversityThreshold
      ) {
        if (!nonDuplicateFallback) {
          nonDuplicateFallback = candidate;
        }
        continue;
      }

      recordSeenFingerprint(seenFingerprints, fp, maxHistory);
      return candidate;
    }
  }

  const chosen = nonDuplicateFallback ?? lastCandidate ?? generator();
  recordSeenFingerprint(seenFingerprints, getExerciseFingerprint(chosen), maxHistory);
  return chosen;
}

export function generateUniqueExerciseForModule(
  module: MathModule,
  difficulty: Difficulty,
  mode: string,
  seenFingerprints: Set<string>,
  options?: Omit<UniqueExerciseOptions, 'avoidSameSkillTwiceInRow'>,
): Exercise {
  return generateUniqueExercise(
    () => module.generateExercise(difficulty, { mode }),
    seenFingerprints,
    {
      ...options,
      avoidSameSkillTwiceInRow: mode === 'mixed',
    },
  );
}
