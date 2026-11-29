export interface User {
  id: number | string;
  nickname: string;
  email: string;
  createdAt: string;
  isGuest: boolean;
}

export interface LadderStep {
  name: string;
  xp: number;
  reached: boolean;
  current: boolean;
}

export interface LevelInfo {
  index: number;
  name: string;
  note: string;
  xp: number;
  spanStart: number;
  spanEnd: number;
  nextXp: number | null;
  nextName: string | null;
  progress: number;
  ladder: LadderStep[];
}

export interface RadarPoint {
  key: string;
  label: string;
  value: number;
}

export interface HeatCell {
  date: string;
  count: number;
  xp: number;
}

export interface RecentEvent {
  kind: string;
  ref: string;
  xp: number;
  label: string;
  at: string;
}

export interface Badge {
  id: string;
  label: string;
  desc: string;
  earned: boolean;
}

export interface Stats {
  xp: number;
  level: LevelInfo;
  streak: number;
  correct: number;
  answered: number;
  wrongCount: number;
  notesDone: number;
  lessonsDone: number;
  labsDone: number;
  huntsDone: number;
  examsTaken: number;
  examBest: number;
  missionPhases: number;
  reportScore: number | null;
  correctByTopic?: Record<string, number>;
  radar: RadarPoint[];
  heatmap: HeatCell[];
  recent: RecentEvent[];
  badges: Badge[];
  counts: { notes: number; lessons: number; labs: number; hunts: number; questions: number; stages: number };
}

export type ModuleType = 'note' | 'lab' | 'hunt' | 'bank' | 'mission' | 'capstone';

export interface RoadmapModule {
  id: string;
  type: ModuleType;
  ref: string;
  title: string;
  desc: string;
  minutes: number;
  need?: number;
  done: boolean;
  detail: string;
}

export interface RoadmapStage {
  id: string;
  no: number;
  title: string;
  tagline: string;
  intro: string;
  output: string;
  modules: RoadmapModule[];
  doneCount: number;
  total: number;
  ratio: number;
  done: boolean;
  unlocked: boolean;
}

export interface NoteBlock {
  type: 'p' | 'ul' | 'ol' | 'code' | 'callout' | 'table' | 'h';
  text?: string;
  items?: string[];
  lang?: string;
  head?: string[];
  rows?: string[][];
}

export interface NoteDetail {
  id: string;
  title: string;
  kicker: string;
  minutes: number;
  xp: number;
  summary: string;
  blocks: NoteBlock[];
  takeaways: string[];
  checkpoint: { q: string; options: string[]; explain?: string; answer?: number };
  done: boolean;
}

export interface LabCard {
  id: string;
  name: string;
  subtitle: string;
  topic: string;
  difficulty: string;
  minutes: number;
  xp: number;
  host: string;
  summary: string;
  done: boolean;
}

export interface LessonSummary {
  id: string;
  no: number;
  title: string;
  minutes: number;
  xp: number;
  summary: string;
  done: boolean;
}

export interface Course {
  id: string;
  title: string;
  kicker: string;
  tagline: string;
  description: string;
  level: string;
  minutes: number;
  outcomes: string[];
  lessons: LessonSummary[];
  done: number;
  total: number;
  ratio: number;
}

export interface CourseLessonRef {
  id: string;
  no: number;
  title: string;
  done: boolean;
}

export interface LessonDetail {
  id: string;
  no: number;
  title: string;
  minutes: number;
  xp: number;
  summary: string;
  blocks: NoteBlock[];
  takeaways: string[];
  checkpoint: { q: string; options: string[]; explain?: string; answer?: number };
  courseId: string;
  courseTitle: string;
  courseKicker: string;
  lessons: CourseLessonRef[];
  done: boolean;
}

export interface LessonResult {
  correct: boolean;
  already?: boolean;
  explain?: string;
  answer?: number;
  message?: string;
  xpEarned?: number;
  stats?: Stats;
}

export interface LabEndpoint {
  path: string;
  status: number;
  note?: string;
}

export interface LabDetail extends LabCard {
  brief: string;
  creds: string;
  objectives: { id: string; text: string }[];
  hints: string[];
  flag: string;
  target: {
    kind: 'sqli' | 'idor' | 'logic' | 'crypto';
    host: string;
    tech: string[];
    endpoints: LabEndpoint[];
  };
  debrief?: { summary: string; rootCause: string; fix: string; tip: string };
}

export interface HuntCard {
  id: string;
  title: string;
  lang: string;
  cwe: string;
  difficulty: string;
  minutes: number;
  xp: number;
  intro: string;
  done: boolean;
  best: number;
}

export interface HuntOption {
  id: string;
  label: string;
}

export interface HuntDetail extends HuntCard {
  file: string;
  code: string[];
  vectors: HuntOption[];
  fixes: HuntOption[];
  hint: string;
  reveal?: {
    vulnLines: number[];
    explain: { root: string; exploit: string; fix: string };
    safeSnippet: string;
  };
}

export interface Question {
  id: string;
  topic: string;
  difficulty: number;
  stem: string;
  options: string[];
}

export interface BankTopicStat {
  topic: string;
  label: string;
  total: number;
  answered: number;
  correct: number;
  accuracy: number;
}

export interface BankStats {
  total: number;
  answered: number;
  correct: number;
  wrongIds: string[];
  accuracy: number;
  perTopic: BankTopicStat[];
}

export interface ExamSummary {
  id: string;
  score: number;
  total: number;
  startedAt: string;
  submittedAt: string | null;
  ratio: number | null;
}

export interface ExamDetailItem {
  questionId: string;
  stem: string;
  topic: string;
  options: string[];
  chosen?: number;
  answer: number;
  correct: boolean;
  explain: string;
}

export interface ExamResult {
  id: string;
  score: number;
  total: number;
  ratio: number;
  details: ExamDetailItem[];
  byTopic: { topic: string; label: string; total: number; correct: number }[];
  submittedAt?: string;
  xpEarned?: number;
  already?: boolean;
}

export interface ExamSession {
  id: string;
  startedAt: string;
  durationMin: number;
  questions: Question[];
}

export interface MissionTask {
  id: string;
  type: 'single' | 'multi';
  prompt: string;
  options: { id: string; label: string }[];
}

export interface MissionPhase {
  id: string;
  no: number;
  title: string;
  tagline: string;
  xp: number;
  narrative: string;
  artifact: { title: string; type: string; text: string };
  tasks: MissionTask[];
  evidence: { id: string; title: string };
  done: boolean;
}

export interface MissionContent {
  id: string;
  code: string;
  name: string;
  client: string;
  window: string;
  testerRole: string;
  scope: string[];
  outOfScope: string[];
  rules: string[];
  brief: string;
  outcome: string;
  report: {
    id: string;
    no: number;
    title: string;
    tagline: string;
    xp: number;
    intro: string;
    rubric: { key: string; label: string; max: number; hint: string }[];
  };
  phases: MissionPhase[];
}

export interface MissionTaskResult {
  chosen: string[];
  correct: boolean;
  explain: string;
}

export interface Evidence {
  id: string;
  title: string;
  detail: string;
}

export interface ReportDraft {
  summary: string;
  riskLevel: string;
  impact: string;
  remediation: string;
  retest: string;
  author?: string;
}

export interface ReportFeedback {
  key: string;
  label: string;
  got: number;
  max: number;
  note: string;
}

export interface MissionPhaseResult {
  done: boolean;
  tasks: Record<string, MissionTaskResult>;
}

export interface MissionState {
  tasks: Record<string, MissionPhaseResult>;
  phasesDone: number;
  evidence: Evidence[];
  reportDraft: ReportDraft;
  reportScore: number | null;
  reportFeedback: ReportFeedback[];
  canSubmitReport: boolean;
  reportSubmitted: boolean;
}

export interface MissionResponse {
  mission: MissionContent;
  state: MissionState;
}

export interface ProfileResponse {
  user: User;
  stats: Stats;
  exams: ExamSummary[];
}

export interface CareerRole {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  outcomes: string[];
  requiredCases: string[];
  missionRequired: boolean;
  competencies: { key: string; label: string; weight: number }[];
}

export interface CareerCaseSummary {
  id: string;
  title: string;
  subtitle: string;
  roleTags: string[];
  minutes: number;
  xp: number;
  difficulty: string;
  brief: string;
  required: boolean;
  score: number;
  delivered: boolean;
  updatedAt: string | null;
}

export interface CareerCompetencyValue {
  key: string;
  label: string;
  weight: number;
  value: number;
}

export interface CareerReadiness {
  role: CareerRole;
  readiness: number;
  level: string;
  ready: boolean;
  missionReady: boolean;
  missingRequired: string[];
  competencies: CareerCompetencyValue[];
  cases: CareerCaseSummary[];
  requiredCases: string[];
  nextActions: { label: string; href: string }[];
  portfolio: {
    caseDeliverables: CareerCaseSummary[];
    technicalReport: number | null;
    notesDone: number;
    labsDone: number;
    huntsDone: number;
  };
  generatedAt: string;
}

export interface CareerResponse {
  role: string | null;
  roles: CareerRole[];
  cases: CareerCaseSummary[];
  readiness: CareerReadiness | null;
}

export interface CareerCaseTask {
  id: string;
  type: 'single' | 'multi';
  prompt: string;
  options: { id: string; label: string }[];
}

export interface CareerDeliverableField {
  key: string;
  label: string;
  hint: string;
  minLength: number;
  placeholder?: string;
}

export interface CareerTaskResult {
  taskId: string;
  chosen: string[];
  correct: boolean;
  answers: string[];
  explain: string;
}

export interface CareerDeliverableResult {
  key: string;
  label: string;
  length: number;
  minLength: number;
  met: boolean;
}

export interface CareerCaseResult {
  score: number;
  passed: boolean;
  taskRatio: number;
  deliverableRatio: number;
  taskResults: CareerTaskResult[];
  deliverableResults: CareerDeliverableResult[];
  debrief: string;
}

export interface CareerCaseProgress {
  score: number;
  delivered: boolean;
  data: {
    answers?: Record<string, string[]>;
    deliverable?: Record<string, string>;
  };
  updatedAt: string;
}

export interface CareerCaseDetail {
  id: string;
  title: string;
  subtitle: string;
  roleTags: string[];
  minutes: number;
  xp: number;
  difficulty: string;
  brief: string;
  artifact: { title: string; type: string; text: string };
  tasks: CareerCaseTask[];
  deliverable: CareerDeliverableField[];
  progress: CareerCaseProgress | null;
  result: CareerCaseResult | null;
}

export interface BackupProgressItem {
  type: string;
  id: string;
  score: number | null;
  data: Record<string, unknown>;
  updatedAt: string;
}

export interface BackupEventItem {
  kind: string;
  ref: string;
  xp: number;
  label: string;
  at: string;
}

export interface BackupAttemptItem {
  questionId: string;
  choice: number;
  correct: boolean;
  at: string;
}

export interface BackupExamItem {
  id: string;
  questions: string[];
  answers: Record<string, number>;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  total: number;
}

export interface BackupCaseItem {
  caseId: string;
  score: number;
  delivered: boolean;
  data: Record<string, unknown>;
  updatedAt: string;
}

export interface BackupSnapshot {
  version: number;
  exportedAt: string;
  user: { nickname: string; isGuest: boolean };
  progress: BackupProgressItem[];
  events: BackupEventItem[];
  attempts: BackupAttemptItem[];
  exams: BackupExamItem[];
  mission: Record<string, unknown> | null;
  report: { draft: Record<string, unknown>; score: number | null; feedback: unknown } | null;
  career: { role: string | null; cases: BackupCaseItem[] };
}

export interface BackupRestoreResult {
  ok: boolean;
  imported: Record<string, number>;
  stats: Stats;
}
