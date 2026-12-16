export type Difficulty = 1 | 2 | 3;

export type SessionLength = 5 | 10 | 15 | 'free';

export type CurriculumDomainId =
  | 'nombres-calculs'
  | 'proportionnalite-fonctions'
  | 'donnees-probas'
  | 'espace-geometrie'
  | 'pensee-informatique';

export type ColorPaletteId =
  | 'peche-panda'
  | 'lavande-douce'
  | 'foret-bambou'
  | 'nuit-etoilee';

export type MascotAccessoryId =
  | 'none'
  | 'glasses'
  | 'scarf'
  | 'bow'
  | 'headphones'
  | 'beret'
  | 'wizard-hat'
  | 'crown';

export type PandaMood = 'idle' | 'happy' | 'excited' | 'encouraging' | 'celebrate';

export type BadgeId =
  | 'first-step'
  | 'streak-3'
  | 'streak-5'
  | 'streak-10'
  | 'perfect-session'
  | 'retry-hero'
  | 'level3-win'
  | 'explorer-3'
  | 'master-level'
  | 'fifty-correct';

export interface ModuleModeOption {
  id: string;
  label: string;
  description: string;
}

export interface DisplayContent {
  kind: 'text' | 'latex';
  value: string;
}

export interface WordBrick {
  id: string;
  text: string;
}

export interface ChoiceOption {
  id: string;
  content: DisplayContent;
  subtitle?: string;
}

export interface CascadeStepSpec {
  expressionLatex: string;
  choices: ChoiceOption[];
  correctChoiceId: string;
  subExprLatex: string;
  expectedValue: number;
  expectedValueDisplay: string;
  ruleHint: string;
  expressionAfterLatex: string;
}

export interface CascadeAnswer {
  completedSteps: number;
  totalSteps: number;
  mistakeCount: number;
  firstMistakeNote?: string;
  finalValueDisplay: string;
}

export interface ScratchBlockNode {
  kind: 'hat' | 'input' | 'action' | 'say' | 'repeat';
  text: string;
  children?: ScratchBlockNode[];
}

export type ExerciseVisual =
  | {
      kind: 'number-line';
      min: number;
      max: number;
      subdivisions: number;
      markerValue: number;
      markerLabel: string;
    }
  | {
      kind: 'dot-pattern';
      steps: Array<{
        label: string;
        cells: Array<{ x: number; y: number; accent?: boolean }>;
      }>;
    }
  | {
      kind: 'data-table';
      headers?: string[];
      rows: Array<{
        label: string;
        values: Array<string | number>;
        highlightCol?: number;
      }>;
    }
  | {
      kind: 'cartesian-plot';
      xMin: number;
      xMax: number;
      yMin: number;
      yMax: number;
      xLabel?: string;
      yLabel?: string;
      points: Array<{ x: number; y: number; label?: string }>;
      connectLines?: boolean;
    }
  | {
      kind: 'bar-chart';
      title?: string;
      yLabel?: string;
      bars: Array<{ label: string; value: number }>;
    }
  | {
      kind: 'urn';
      balls: Array<{
        color: 'red' | 'blue' | 'green' | 'amber' | 'purple';
        label: string;
      }>;
    }
  | {
      kind: 'scratch-blocks';
      blocks: ScratchBlockNode[];
    }
  | {
      kind: 'geometry-svg';
      width: number;
      height: number;
      ariaLabel: string;
      primitives: GeometryPrimitive[];
    };

export type GeometryColor = 'slate' | 'indigo' | 'emerald' | 'amber' | 'rose';
export type GeometryFill = 'none' | 'indigo-soft' | 'emerald-soft' | 'amber-soft' | 'rose-soft' | 'slate-soft';

export type GeometryPrimitive =
  | {
      kind: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke?: GeometryColor;
      strokeWidth?: number;
      dashed?: boolean;
    }
  | {
      kind: 'polygon';
      points: string;
      fill?: GeometryFill;
      stroke?: GeometryColor;
      strokeWidth?: number;
      dashed?: boolean;
    }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill?: GeometryFill;
      stroke?: GeometryColor;
      strokeWidth?: number;
      dashed?: boolean;
    }
  | {
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill?: GeometryFill;
      stroke?: GeometryColor;
      strokeWidth?: number;
      dashed?: boolean;
    }
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill?: GeometryFill;
      stroke?: GeometryColor;
      strokeWidth?: number;
      dashed?: boolean;
    }
  | {
      kind: 'arc';
      d: string;
      fill?: GeometryFill;
      stroke?: GeometryColor;
      strokeWidth?: number;
    }
  | {
      kind: 'text';
      x: number;
      y: number;
      text: string;
      color?: GeometryColor;
      size?: number;
      bold?: boolean;
      anchor?: 'start' | 'middle' | 'end';
    }
  | {
      kind: 'dot';
      cx: number;
      cy: number;
      r?: number;
      color?: GeometryColor;
    };

export interface NumberLineInputConfig {
  min: number;
  max: number;
  subdivisions: number;
  pointLabel?: string;
}

export interface CartesianGridReferencePoint {
  x: number;
  y: number;
  label: string;
  color?: 'indigo' | 'emerald' | 'rose';
}

export interface CartesianGridInputConfig {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  pointLabel?: string;
  referencePoints?: CartesianGridReferencePoint[];
}

export type InputKind =
  | 'math-editor'
  | 'word-bricks'
  | 'choice-cards'
  | 'multi-select'
  | 'cascade-steps'
  | 'number-line'
  | 'cartesian-grid';

export interface Exercise {
  id: string;
  moduleId: string;
  difficulty: Difficulty;
  mode: string;
  skillTag: string;
  skillLabel: string;
  prompt: {
    instruction: string;
    content: DisplayContent;
    visual?: ExerciseVisual;
  };
  inputKind: InputKind;
  inputConfig?: {
    allowFraction?: boolean;
    allowOperators?: boolean;
    allowParens?: boolean;
    allowDecimal?: boolean;
    allowNegative?: boolean;
    placeholder?: string;
    bricks?: WordBrick[];
    bricksPlaceholder?: string;
    bricksBankLabel?: string;
    bricksSubmitLabel?: string;
    choices?: ChoiceOption[];
    choiceColumns?: 2 | 3;
    multiSelectOptions?: ChoiceOption[];
    allowEmptySelection?: boolean;
    cascadeSteps?: CascadeStepSpec[];
    softTimerSeconds?: number;
    numberLine?: NumberLineInputConfig;
    cartesianGrid?: CartesianGridInputConfig;
  };
  payload: unknown;
}

export interface DecompositionStep {
  title: string;
  description: string;
  mathLatex?: string;
  badge?: string;
}

export interface TreeNodeDisplay {
  id: string;
  opSymbol?: string;
  label: string;
  latex: string;
  role?: string;
  children?: [TreeNodeDisplay, TreeNodeDisplay];
}

export interface ValidationResult {
  isCorrect: boolean;
  feedback: string;
  hint?: string;
  expectedDisplay: DisplayContent;
  userDisplay: DisplayContent;
  decomposition?: {
    summary: string;
    steps: DecompositionStep[];
    tree?: TreeNodeDisplay;
  };
}

export interface MathModule {
  id: string;
  title: string;
  shortDescription: string;
  level: string;
  domain?: CurriculumDomainId;
  modes: ModuleModeOption[];
  defaultMode: string;
  difficultyDescriptions?: Record<Difficulty, string>;
  modeSectionLabel?: string;
  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise;
  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult;
}

export interface SessionAttempt {
  exercise: Exercise;
  result: ValidationResult;
  timestamp: string;
}

export interface SessionSummary {
  moduleId: string;
  moduleTitle: string;
  difficulty: Difficulty;
  modeLabel: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  attempts: SessionAttempt[];
  bestStreakInSession: number;
}

export interface UpcomingModule {
  id: string;
  title: string;
  shortDescription: string;
  level: string;
  domain?: CurriculumDomainId;
}

export interface ProgressionState {
  xp: number;
  bamboos: number;
  unlockedAccessories: MascotAccessoryId[];
  equippedAccessory: MascotAccessoryId;
  unlockedPalettes: ColorPaletteId[];
  unlockedBadges: Record<string, string>;
  sessionsCompleted: number;
  perfectSessions: number;
  retryPerfectSessions: number;
  level3CorrectCount: number;
  modulesTried: string[];
}

export interface SessionRewardReport {
  xpEarned: number;
  bamboosEarned: number;
  previousLevel: number;
  newLevel: number;
  newBadges: BadgeId[];
}

export interface SessionMistakeRecord {
  skillLabel: string;
  prompt: string;
  userAnswer: string;
  expectedAnswer: string;
  feedback: string;
  methodSummary?: string;
}

export interface SessionHistoryEntry {
  endedAt: string;
  moduleId: string;
  moduleTitle: string;
  difficulty: Difficulty;
  modeLabel: string;
  correctCount: number;
  totalCount: number;
  durationSeconds: number;
  bestStreakInSession: number;
  mistakes: SessionMistakeRecord[];
}

export interface AppState {
  profile: {
    name: string;
    mascotName: string;
  };
  settings: {
    theme: 'light' | 'dark';
    colorPalette: ColorPaletteId;
    soundEnabled: boolean;
    timerEnabled: boolean;
  };
  stats: {
    currentStreak: number;
    bestStreak: number;
    totalAnswered: number;
    totalCorrect: number;
    moduleMastery: Record<string, Record<Difficulty, boolean[]>>;
  };
  progression: ProgressionState;
  sessionHistory?: SessionHistoryEntry[];
}

export interface UserProfileRecord {
  id: string;
  updatedAt: string;
  state: AppState;
}

export interface RemoteUserSummary {
  id: string;
  name: string;
  mascotName: string;
  xp: number;
  equippedAccessory: MascotAccessoryId;
  colorPalette: ColorPaletteId;
  sessionsCompleted: number;
  updatedAt: string;
}

export interface DriveSyncConfig {
  scriptUrl: string;
  secretToken: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
