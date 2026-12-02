/* 문제은행, 기록과 브라우저 전역 자료에 쓰는 공통 자료형을 정의한다. */

export type Choice = {
  text?: string;
  html?: string;
  images?: string[];
};

export type AnswerHotspotSegment = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type AnswerHotspot = AnswerHotspotSegment & {
  choice: number;
  segments?: AnswerHotspotSegment[];
};

export type LearningSolution = {
  label: string;
  html: string;
  source?: string;
  url?: string;
};

export type Question = {
  number: number;
  text?: string;
  html?: string;
  ocrText?: string;
  /** Display-only projection of a checked print source. Answer positions stay in the bank. */
  reviewedPrint?: {
    stemHtml: string;
    choices: { marker: string; html: string }[];
    image: string;
    visual: boolean;
    figures?: string[];
    choiceFigures?: string[][];
    solutionHtml?: string;
    learningSolution?: LearningSolution;
    solutionImage?: string;
    solutionPages?: string[];
    answerKey?: number;
    sourceNumber?: number;
    partial?: boolean;
    deferredOriginal?: boolean;
    sourceLabel?: string;
    printedAnswer?: number;
  };
  images?: string[];
  sourceImage?: string | null;
  sourceImageSize?: number[];
  bookCorrection?: { note: string; originalImage?: string };
  /** Text for book filtering only. Scanned questions still display their original image. */
  bookFilterText?: string;
  bookSourceNumber?: number;
  choices: Choice[];
  answer: number;
  answerRate?: number | null;
  hint?: string;
  explanation?: string;
  explanationHtml?: string;
  explanationFormula?: { tex: string; label: string };
  explanationImages?: string[];
  originalExplanationImagesFolded?: boolean;
  imageOnly?: boolean;
  _subject?: string;
  sourceSubject?: string;
  targetSubject?: string;
  targetRelevance?: 'core' | 'related' | 'peripheral';
  targetMapping?: 'legacy-subject' | 'related-concept';
  sourceQualification?: string;
  _originRoundId?: string;
  _originalNumber?: number;
  answerHotspots?: AnswerHotspot[];
  source?: string;
  explanationProvenance?: string;
  explanationType?: string;
  explanationBasis?: string;
  problemUrl?: string;
  explanationMatchScore?: number;
  additionalExplanations?: Array<{
    label: string;
    source: string;
    text: string;
  }>;
  sourcePage?: string;
  visualSource?: string;
  teacherHint?: string;
  bookVerified?: boolean;
  midtermTextbook?: boolean;
  midtermLegacyEquivalentIds?: string[];
  midtermMatch?: 'direct' | 'related';
  midtermPriority?: 'repeat' | 'recent' | 'note' | 'related';
  midtermCalculation?: boolean;
  midtermDuplicateOf?: string;
  midtermOccurrences?: string[];
  midtermLatestSource?: string;
  midtermPriorSource?: string;
  midtermPdfSources?: Array<{
    year: number;
    session: number;
    number: number;
    pdfPage: number;
    printedPage: number;
  }>;
};

export type Round = {
  id: string;
  qualificationKey?: string;
  qualification?: string;
  shortQualification?: string;
  year: number;
  session?: string;
  date?: string;
  sortKey?: string;
  title: string;
  subjects: string[];
  questions: Question[];
  kind?: string;
  sourceQualification?: string;
  semester?: 1 | 2;
  examKind?: 'midterm' | 'final' | 'quiz' | 'other';
  textbook?: string;
};

export type Catalog = {
  key: string;
  name: string;
  shortName?: string;
  rounds: Round[];
  isVirtual?: boolean;
  isPlaceholder?: boolean;
  roundCount?: number;
  questionCount?: number;
};

export type QuestionItem = {
  sourceQuestionId?: string;
  round: Round;
  question: Question;
  subject: string;
  id: string;
};

export type StudyMode = 'learn' | 'exam';
export type CurriculumScope = 'all-mapped' | 'current' | 'legacy-original';

// 계산 목록에서 범위를 바꿔도 숨겨진 문항의 답·킵과 정렬을 복원한다.
export type CalculationReview = {
  numericAnswersOnly?: true;
  answerOrder: string[];
  reasons: Record<string, string>;
  priority: boolean;
  sort: 'answer' | 'number';
  compact: boolean;
  hiddenAnswers: Record<string, number>;
  hiddenKept: string[];
};

export type SessionState = {
  qualificationKey?: string;
  id: string;
  mode: StudyMode;
  title: string;
  items: QuestionItem[];
  answers: Record<string, number>;
  kept: string[];
  page: number;
  pageSize: number;
  startedAt: number;
  remainingSeconds: number;
  finished: boolean;
  resultSent: boolean;
  calculationMode?: boolean;
  calculationReview?: CalculationReview;
};

export type AttemptRecord = {
  count: number;
  correctCount: number;
  wrongCount: number;
  lastChoice: number;
  lastCorrect: boolean;
  at: number;
};

export type LegacyStore = {
  theme?: 'system' | 'light' | 'dark';
  fontScale?: number;
  bookmarks?: string[];
  wrong?: Record<string, { count?: number; at?: number } | number | boolean>;
  attempts?: Record<string, AttemptRecord>;
  progress?: Record<string, unknown>;
  history?: Array<Record<string, unknown>>;
  notes?: Record<string, unknown>;
  sync?: {
    bookmarks?: Record<string, { value: boolean; at: number }>;
  };
};

export type PatchSource = {
  archive?: boolean;
  base?: string;
  commit: string;
  files: Array<{
    path: string;
    description?: string;
    before?: string;
    after?: string;
  }>;
};

declare global {
  interface Window {
    CBT_DATA_HVAC?: Catalog;
    CBT_DATA_HANSOL_HVAC?: Catalog;
    CBT_DATA_HVAC_HANSOL_BOOK?: Catalog;
    CBT_DATA_SAFETY?: Catalog;
    CBT_DATA_ENERGY?: Catalog;
    CBT_DATA_ENERGY_MIDTERM?: Catalog;
    CBT_DATA_ENERGY_TEXTBOOK?: Catalog;
    CBT_DATA_ENERGY_RESTORED?: Catalog;
    CBT_DATA_ENERGY_BOOK_EARLIER?: Catalog;
    CBT_DATA_ENERGY_ENGINEER?: Catalog;
    CBT_DATA_MAINTENANCE?: Catalog;
    CBT_DATA_MAINTENANCE_ENGINEER?: Catalog;
    CBT_DATA_SAFETY_ENGINEER?: Catalog;
    CBT_DATA_ELECTRIC_CRAFTSMAN?: Catalog;
    CBT_DATA_GAS_CRAFTSMAN?: Catalog;
    CBT_DATA_HAZARDOUS_CRAFTSMAN?: Catalog;
    CBT_DATA_INFORMATION_ENGINEER?: Catalog;
    CBT_DATA_FORKLIFT_CRAFTSMAN?: Catalog;
    CBT_DATA_JEWELRY?: Catalog[];
    CBT_APP_SPACE?: 'industrial' | 'jewelry';
    CBT_DISPLAY_MODE?: 'mobile' | 'desktop';
    CBT_DISPLAY_PREFERENCE?: 'auto' | 'mobile' | 'desktop';
    CBT_LOADED_QUALIFICATION?: string;
    CBT_CATALOG_INDEX?: Array<{
      key: string;
      name: string;
      shortName?: string;
      rounds: number;
      questions: number;
    }>;
    CBT_UPDATE_AVAILABLE?: boolean;
    CBT_PWA_REGISTRATION_ERROR?: boolean;
    CBT_APPLY_PWA_UPDATE?: (reloadPage?: boolean) => Promise<void>;
    CBT_CHANGELOG?: {
      currentVersion?: string;
      versions?: Record<string, string>;
      entries?: Array<{
        version: string;
        scope?: string;
        date?: string;
        title: string;
        summary?: string;
        tags?: string[];
        changes?: string[];
        source?: PatchSource;
      }>;
    };
  }
}

export {};
