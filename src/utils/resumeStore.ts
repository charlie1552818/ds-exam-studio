export const RESUME_STORAGE_KEY = 'ds-exam-studio-resume-v1';

export type ResumeView = 'framework' | 'knowledge' | 'problems' | 'mockbank' | 'reader';

export interface ResumeState {
  lastView?: ResumeView;
  knowledgeCardId?: string;
  knowledgeCardTitle?: string;
  problemId?: string;
  problemTitle?: string;
  paperId?: number;
  paperTitle?: string;
  questionIdx?: number;
  updatedAt?: number;
}

export function loadResumeState(): ResumeState {
  try {
    const raw = window.localStorage.getItem(RESUME_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ResumeState;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveResumeState(state: ResumeState): void {
  try {
    window.localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}
