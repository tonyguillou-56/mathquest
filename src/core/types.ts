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
  | 'nuit-etoilee'
  | 'cerisier-sakura'
  | 'aurore-boreale'
  | 'miel-soleil';

export type MascotAccessoryId =
  | 'none'
  | 'glasses'
  | 'scarf'
  | 'bow'
  | 'headphones'
  | 'beret'
  | 'wizard-hat'
  | 'crown'
  | 'flower'
  | 'sunglasses'
  | 'bowtie'
  | 'singing-mic'
  | 'beanie'
  | 'flower-crown'
  | 'star-cape';

export type MascotSpeciesId =
  | 'red-panda'
  | 'kitten'
  | 'giant-panda'
  | 'wolf'
  | 'arctic-fox'
  | 'owl'
  | 'raccoon'
  | 'dragon';

export type BadgeTier = 'bronze' | 'silver' | 'gold';

export type PandaMood = 'idle' | 'happy' | 'excited' | 'encouraging' | 'celebrate';

export type BadgeId =
  | 'first-step'
  | 'streak-3'
  | 'streak-5'
  | 'streak-10'
  | 'streak-20'
  | 'perfect-session'
  | 'perfect-5'
  | 'perfect-15'
  | 'retry-hero'
  | 'retry-5'
  | 'explorer-3'
  | 'explorer-7'
  | 'explorer-all'
  | 'master-level'
  | 'master-5'
  | 'master-15'
  | 'master-chapter'
  | 'stars-20'
  | 'stars-60'
  | 'stars-100'
  | 'level3-win'
  | 'level3-25'
  | 'level3-75'
  | 'domain-calcul'
  | 'domain-prop'
  | 'domain-data'
  | 'domain-geo'
  | 'domain-code'
  | 'fifty-correct'
  | 'correct-150'
  | 'correct-350'
  | 'sessions-10'
  | 'sessions-30'
  | 'collector-6'
  | 'lighthouse-1'
  | 'lighthouse-all';

export type IslandId =
  | 'island-1'
  | 'island-2n'
  | 'island-2s'
  | 'island-3n'
  | 'island-3s'
  | 'island-6';

export type IslandRoute = 'start' | 'north' | 'south' | 'final';

export interface AdventureState {
  litLighthouses: IslandId[];
  openedChests: IslandId[];
  overrideUnlockedIslands: IslandId[];
  freeAccessMode: boolean;
  parentPin?: string;
  lastVisitedIsland?: IslandId;
}

export interface ChestOpenedEvent {
  islandId: IslandId;
  islandName: string;
  bamboos: number;
}

export interface LighthouseOutcome {
  islandId: IslandId;
  islandName: string;
  passed: boolean;
  newlyLit: boolean;
  correctCount: number;
  totalCount: number;
  bamboosBonus: number;
  xpBonus: number;
}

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

export interface MemoVisualDiagram {
  kind: 'geometry-svg';
  width: number;
  height: number;
  ariaLabel: string;
  primitives: GeometryPrimitive[];
}

export interface MemoCard {
  title: string;
  badge?: string;
  explanation: string;
  formulaLatex?: string;
  exampleLatex?: string;
  exampleText?: string;
  tip?: string;
  diagram?: MemoVisualDiagram;
}

export interface ModuleMemo {
  moduleId: string;
  title: string;
  subtitle: string;
  cards: MemoCard[];
}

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
  hints?: string[];
  inputKind: InputKind;
  inputConfig?: {
    allowFraction?: boolean;
    allowOperators?: boolean;
    allowParens?: boolean;
    allowDecimal?: boolean;
    allowNegative?: boolean;
    allowVariables?: boolean | string[];
    allowPowers?: boolean;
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
  hintUsed?: boolean;
  hintLevel?: number;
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
  unlockedSpecies: MascotSpeciesId[];
  equippedSpecies: MascotSpeciesId;
  mascotNames: Partial<Record<MascotSpeciesId, string>>;
  unlockedBadges: Record<string, string>;
  sessionsCompleted: number;
  perfectSessions: number;
  retryPerfectSessions: number;
  level3CorrectCount: number;
  modulesTried: string[];
}

export interface DailyQuestState {
  completedDates: string[];
  lastCompletedDate?: string;
  totalCompleted: number;
}

export interface DailyQuestOutcome {
  dateKey: string;
  questionCount: 5 | 10;
  correctCount: number;
  newlyCompletedToday: boolean;
  bamboosBonus: number;
  xpBonus: number;
  totalDaysCompleted: number;
  daysLast7: number;
}

export interface SessionRewardReport {
  xpEarned: number;
  bamboosEarned: number;
  previousLevel: number;
  newLevel: number;
  newBadges: BadgeId[];
  starsGained?: StarGainEvent[];
  newSpecies?: MascotSpeciesId[];
  chestsOpened?: ChestOpenedEvent[];
  lighthouseOutcome?: LighthouseOutcome;
  dailyQuestOutcome?: DailyQuestOutcome;
}

export type StarCount = 0 | 1 | 2 | 3;

export interface LevelMasteryRecord {
  recentWindow: boolean[];
  totalAnswered: number;
  totalCorrect: number;
  mixedAnswered: number;
  starsEarned: StarCount;
  skillsMastered: string[];
  modesPracticed: string[];
}

export interface StarGainEvent {
  moduleId: string;
  difficulty: Difficulty;
  previousStars: StarCount;
  newStars: StarCount;
  xpBonus: number;
  bambooBonus: number;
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
    featuredBadgeId?: BadgeId | null;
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
    moduleMastery: Record<string, Record<Difficulty, LevelMasteryRecord>>;
  };
  progression: ProgressionState;
  adventure: AdventureState;
  dailyQuest?: DailyQuestState;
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
  xp?: number;
  equippedAccessory: MascotAccessoryId;
  equippedSpecies?: MascotSpeciesId;
  featuredBadgeId?: BadgeId | null;
  colorPalette: ColorPaletteId;
  sessionsCompleted?: number;
  updatedAt: string;
  hasPin?: boolean;
  mustChangePin?: boolean;
  allowRenameOnFirstLogin?: boolean;
}

export interface AuthSession {
  userId: string;
  sessionToken: string;
  expiresAt: number;
  rememberMe: boolean;
}

export type PinValidationError =
  | 'length'
  | 'non-digits'
  | 'all-same'
  | 'sequence'
  | 'repeated-pattern'
  | 'same-as-temporary'
  | 'same-as-current';

export interface PinValidationResult {
  valid: boolean;
  error?: PinValidationError;
  message?: string;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  mascotName: string;
  equippedSpecies: MascotSpeciesId;
  equippedAccessory: MascotAccessoryId;
  featuredBadgeId?: BadgeId | null;
  hasPin: boolean;
  mustChangePin: boolean;
  allowRenameOnFirstLogin: boolean;
  updatedAt: string;
  adventure: {
    freeAccessMode: boolean;
    overrideUnlockedIslands: IslandId[];
  };
}

export interface DriveSyncConfig {
  scriptUrl: string;
  secretToken: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
