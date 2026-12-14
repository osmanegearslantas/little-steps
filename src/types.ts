export type Priority = 'low' | 'medium' | 'high';

export interface Step {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  emoji: string;
  priority: Priority;
  /** YYYY-MM-DD or null */
  dueDate: string | null;
  /** HH:mm or null */
  reminderTime: string | null;
  reminder: boolean;
  steps: Step[];
  done: boolean;
  createdAt: number;
}

/** Shape returned by the AI organizer (server or local fallback). */
export interface DraftTask {
  title: string;
  emoji: string;
  priority: Priority;
  dueDate: string | null;
  reminderTime: string | null;
  steps: { title: string; minutes: number }[];
}

/**
 * none: hepsi görevdi · partial: küfür/alakasız kısımlar atlandı
 * profanity: görev yok, küfür/argo var · offtopic: görev yok, alakasız
 */
export type OrganizeNotice = 'none' | 'partial' | 'profanity' | 'offtopic';

export interface OrganizeResult {
  tasks: DraftTask[];
  source: 'ai' | 'local';
  notice: OrganizeNotice;
}
