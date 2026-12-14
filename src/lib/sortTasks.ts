import type { Task } from '../types';

/** Tarihi yakın olan önce, sonra öncelik, sonra en yeni */
export function sortTasks(tasks: Task[]) {
  const p = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort(
    (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || p[a.priority] - p[b.priority] || b.createdAt - a.createdAt,
  );
}
