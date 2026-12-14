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
  /** Hatırlatma zamanı (ISO), yoksa null */
  reminderAt?: string | null;
  /** Hatırlatma gösterildi mi */
  reminderFired?: boolean;
  steps: Step[];
  done: boolean;
  createdAt: number;
  /** Tamamlandığı an (ms) */
  completedAt?: number;
  /** Metinlerin yazıldığı dil (ör. "tr"). Uygulama dili değişince görev o dile çevrilir. */
  lang?: string;
  /** Daha önce çevrilmiş halleri: dil → başlık ve adımlar (aynı dile dönünce yeniden çevirmeye gerek kalmaz) */
  texts?: Record<string, { title: string; steps: string[] }>;
}

/** Shape returned by the AI organizer (server or local fallback). */
export interface DraftTask {
  title: string;
  emoji: string;
  priority: Priority;
  dueDate: string | null;
  reminderTime: string | null;
  /** Hatırlatma zamanı (ISO). Gün/saat söylendiyse otomatik dolar, kullanıcı değiştirebilir. */
  reminderAt?: string | null;
  steps: { title: string; minutes: number }[];
  /** Yazıldığı dil; "?" = bilinmiyor (yapay zekasız yedek düzenleyici kullanıcının kelimelerini kopyalar → sonra çevrilir) */
  lang?: string;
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
