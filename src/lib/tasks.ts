import { Task } from '@/types';

/**
 * Checks if a task is overdue:
 * - Task is NOT Completed
 * - dueDate is strictly before today (end of day)
 * - Never mark completed tasks as overdue
 */
export function isTaskOverdue(task: Task, refDate: Date = new Date()): boolean {
  if (task.status === 'Completed') return false;
  if (!task.dueDate) return false;
  const due = new Date(task.dueDate);
  if (isNaN(due.getTime())) return false;
  due.setHours(23, 59, 59, 999);
  return due < refDate;
}

/**
 * Counts total overdue tasks in an array
 */
export function countOverdueTasks(tasks: Task[], refDate: Date = new Date()): number {
  return tasks.filter(t => isTaskOverdue(t, refDate)).length;
}

/**
 * Counts pending / in-progress tasks
 */
export function countPendingTasks(tasks: Task[]): number {
  return tasks.filter(t => t.status === 'Pending' || t.status === 'In Progress' || t.status === 'Review').length;
}
