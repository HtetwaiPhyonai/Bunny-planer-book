import test from 'node:test';
import assert from 'node:assert/strict';
import type { PlannerTask } from '../types/planner';
import {
  computeTaskTogglePatch,
  getRolloverCandidates,
  getTasksForDate,
  isTaskCompletedOnDate,
  sanitizePlacedStickers,
  taskAppliesOnDate,
} from './taskRecurrence';

function makeTask(overrides: Partial<PlannerTask> = {}): PlannerTask {
  return {
    id: 't1',
    ownerId: 'u1',
    dateKey: '2026-12-28', // Monday
    text: 'Water plants',
    timeSlot: '',
    endTime: '',
    kind: 'task',
    priority: 'normal',
    completed: false,
    order: 0,
    ...overrides,
  };
}

test('one-time task only applies on its anchor date', () => {
  const t = makeTask({ dateKey: '2026-12-28', recurrence: 'none' });
  assert.equal(taskAppliesOnDate(t, '2026-12-28'), true);
  assert.equal(taskAppliesOnDate(t, '2026-12-29'), false);
  assert.equal(taskAppliesOnDate(t, '2026-12-27'), false);
});

test('daily recurring task applies on anchor date and all future dates', () => {
  const t = makeTask({ dateKey: '2026-12-28', recurrence: 'daily' });
  assert.equal(taskAppliesOnDate(t, '2026-12-27'), false);
  assert.equal(taskAppliesOnDate(t, '2026-12-28'), true);
  assert.equal(taskAppliesOnDate(t, '2027-01-03'), true);
});

test('weekdays recurring task skips Saturday and Sunday', () => {
  const t = makeTask({ dateKey: '2026-12-25', recurrence: 'weekdays' }); // Friday
  assert.equal(taskAppliesOnDate(t, '2026-12-25'), true); // Fri
  assert.equal(taskAppliesOnDate(t, '2026-12-26'), false); // Sat
  assert.equal(taskAppliesOnDate(t, '2026-12-27'), false); // Sun
  assert.equal(taskAppliesOnDate(t, '2026-12-28'), true); // Mon
});

test('weekly recurring task matches same weekday on or after anchor', () => {
  const t = makeTask({ dateKey: '2026-12-28', recurrence: 'weekly' }); // Monday
  assert.equal(taskAppliesOnDate(t, '2026-12-21'), false); // previous Mon
  assert.equal(taskAppliesOnDate(t, '2026-12-28'), true); // anchor Mon
  assert.equal(taskAppliesOnDate(t, '2026-12-29'), false); // Tue
  assert.equal(taskAppliesOnDate(t, '2027-01-04'), true); // next Mon
});

test('recurring task completion is tracked independently per date', () => {
  const t = makeTask({ dateKey: '2026-12-28', recurrence: 'daily', completedDates: [] });
  const doneMon = computeTaskTogglePatch(t, '2026-12-28');
  assert.deepEqual(doneMon.completedDates, ['2026-12-28']);
  assert.equal(doneMon.completed, true);

  const updated = { ...t, ...doneMon };
  assert.equal(isTaskCompletedOnDate(updated, '2026-12-28'), true);
  assert.equal(isTaskCompletedOnDate(updated, '2026-12-29'), false);

  const doneTue = computeTaskTogglePatch(updated, '2026-12-29');
  assert.deepEqual(doneTue.completedDates, ['2026-12-29', '2026-12-28']);

  const projected = getTasksForDate([{ ...updated, ...doneTue }], '2026-12-30');
  assert.equal(projected.length, 1);
  assert.equal(projected[0].completed, false);
});

test('rollover candidates include only recent incomplete one-time tasks', () => {
  const tasks = [
    makeTask({ id: 'yesterday', dateKey: '2026-12-28', completed: false }),
    makeTask({ id: 'done', dateKey: '2026-12-28', completed: true }),
    makeTask({ id: 'recurring', dateKey: '2026-12-28', recurrence: 'daily', completed: false }),
    makeTask({ id: 'schedule', dateKey: '2026-12-28', kind: 'schedule', completed: false }),
    makeTask({ id: 'too-old', dateKey: '2026-12-10', completed: false }),
    makeTask({ id: 'today', dateKey: '2026-12-29', completed: false }),
  ];
  const candidates = getRolloverCandidates(tasks, '2026-12-29', 7);
  assert.deepEqual(
    candidates.map((t) => t.id),
    ['yesterday']
  );
});

test('sanitizePlacedStickers clamps values and enforces max 24 items', () => {
  const many = Array.from({ length: 30 }, (_, idx) => ({
    id: `st_${idx}`,
    src: '/src/assets/images/test.png',
    title: 'Tea',
    x: 250,
    y: -50,
    scale: 10,
    rotate: 900,
    extraField: 'drop me',
  }));
  const cleaned = sanitizePlacedStickers(many);
  assert.equal(cleaned.length, 24);
  assert.equal(cleaned[0].x, 120);
  assert.equal(cleaned[0].y, -20);
  assert.equal(cleaned[0].scale, 3);
  assert.equal(cleaned[0].rotate, 360);
  assert.equal('extraField' in cleaned[0], false);
});
