import { PlannerTask, SCHEMA_LIMITS, TaskRecurrence } from '../types/planner';
import { parseDateKey, shiftDateKey } from './dates';

const VALID_RECURRENCES: TaskRecurrence[] = ['none', 'daily', 'weekdays', 'weekly'];

export function normalizeRecurrence(value: unknown): TaskRecurrence {
  return VALID_RECURRENCES.includes(value as TaskRecurrence)
    ? (value as TaskRecurrence)
    : 'none';
}

export function isRecurringTask(task: Pick<PlannerTask, 'recurrence'>): boolean {
  const rec = normalizeRecurrence(task.recurrence);
  return rec !== 'none';
}

/**
 * Returns true if a task applies on targetDateKey.
 * Non-recurring tasks only match their anchor dateKey.
 * Recurring tasks match targetDateKey >= task.dateKey according to their schedule.
 */
export function taskAppliesOnDate(
  task: Pick<PlannerTask, 'dateKey' | 'recurrence'>,
  targetDateKey: string
): boolean {
  const rec = normalizeRecurrence(task.recurrence);
  if (rec === 'none') {
    return task.dateKey === targetDateKey;
  }
  if (targetDateKey < task.dateKey) {
    return false;
  }
  if (rec === 'daily') {
    return true;
  }
  const targetDay = parseDateKey(targetDateKey).getDay(); // 0=Sun..6=Sat
  if (rec === 'weekdays') {
    return targetDay >= 1 && targetDay <= 5;
  }
  // weekly: match same day-of-week as anchor dateKey
  const anchorDay = parseDateKey(task.dateKey).getDay();
  return targetDay === anchorDay;
}

/**
 * Returns whether a task is marked completed on a specific dateKey.
 * Recurring tasks track completions per date in completedDates; one-time tasks use `completed`.
 */
export function isTaskCompletedOnDate(
  task: Pick<PlannerTask, 'dateKey' | 'recurrence' | 'completed' | 'completedDates'>,
  targetDateKey: string
): boolean {
  if (!isRecurringTask(task)) {
    return Boolean(task.completed);
  }
  if (Array.isArray(task.completedDates) && task.completedDates.length > 0) {
    return task.completedDates.includes(targetDateKey);
  }
  // Backwards-compatibility if a recurring task had `completed: true` on its anchor date
  return task.dateKey === targetDateKey && Boolean(task.completed);
}

/**
 * Projects tasks for a given date, setting `completed` to the completion state on that date.
 */
export function getTasksForDate(
  tasks: PlannerTask[],
  targetDateKey: string
): PlannerTask[] {
  return tasks
    .filter((task) => taskAppliesOnDate(task, targetDateKey))
    .map((task) =>
      isRecurringTask(task)
        ? { ...task, completed: isTaskCompletedOnDate(task, targetDateKey) }
        : task
    );
}

/**
 * Computes the next completed/completedDates patch when toggling a task on targetDateKey.
 */
export function computeTaskTogglePatch(
  task: Pick<PlannerTask, 'dateKey' | 'recurrence' | 'completed' | 'completedDates'>,
  targetDateKey: string
): { completed: boolean; completedDates?: string[] } {
  if (!isRecurringTask(task)) {
    return { completed: !task.completed };
  }
  const currentSet = new Set(Array.isArray(task.completedDates) ? task.completedDates : []);
  if (task.completed && currentSet.size === 0) {
    currentSet.add(task.dateKey);
  }
  const currentlyDone = currentSet.has(targetDateKey);
  if (currentlyDone) {
    currentSet.delete(targetDateKey);
  } else {
    currentSet.add(targetDateKey);
  }
  const nextDates = Array.from(currentSet)
    .filter((dk) => /^\d{4}-\d{2}-\d{2}$/.test(dk))
    .sort((a, b) => b.localeCompare(a))
    .slice(0, SCHEMA_LIMITS.TASK_COMPLETED_DATES_MAX);
  return {
    completed: nextDates.includes(task.dateKey),
    completedDates: nextDates,
  };
}

/**
 * Finds incomplete one-time tasks from the previous `lookbackDays` days before `targetDateKey`
 * so the user can roll them forward in one click.
 */
export function getRolloverCandidates(
  tasks: PlannerTask[],
  targetDateKey: string,
  lookbackDays = 7
): PlannerTask[] {
  const earliestKey = shiftDateKey(targetDateKey, -lookbackDays);
  return tasks
    .filter(
      (task) =>
        task.kind !== 'schedule' &&
        !isRecurringTask(task) &&
        !task.completed &&
        task.dateKey >= earliestKey &&
        task.dateKey < targetDateKey
    )
    .sort((a, b) => {
      const dateCmp = b.dateKey.localeCompare(a.dateKey);
      return dateCmp !== 0 ? dateCmp : a.order - b.order;
    });
}

/**
 * Sanitizes placedStickers to match Firestore validation bounds.
 */
export function sanitizePlacedStickers(
  raw: unknown
): Array<{
  id: string;
  src: string;
  title: string;
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
}> {
  if (!Array.isArray(raw)) return [];
  const clampNum = (val: unknown, min: number, max: number): number | undefined => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
    return Math.min(max, Math.max(min, val));
  };
  return raw
    .slice(0, SCHEMA_LIMITS.PLACED_STICKERS_MAX)
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).id === 'string' &&
        typeof (item as Record<string, unknown>).src === 'string'
    )
    .map((item) => {
      const x = clampNum(item.x, -20, 120);
      const y = clampNum(item.y, -20, 120);
      const scale = clampNum(item.scale, 0.25, 3);
      const rotate = clampNum(item.rotate, -360, 360);
      return {
        id: String(item.id).slice(0, 128),
        src: String(item.src).slice(0, 300),
        title: typeof item.title === 'string' ? item.title.slice(0, 100) : '',
        ...(x !== undefined ? { x } : {}),
        ...(y !== undefined ? { y } : {}),
        ...(scale !== undefined ? { scale } : {}),
        ...(rotate !== undefined ? { rotate } : {}),
      };
    });
}
