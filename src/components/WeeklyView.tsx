import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import {
  ART_ASSETS,
  PlannerEntry,
  PlannerTask,
  SCHEMA_LIMITS,
  TaskKind,
  TaskPriority,
  TaskRecurrence,
  WeeklyPlan,
} from '../types/planner';
import { getTasksForDate, isRecurringTask } from '../lib/taskRecurrence';
import {
  formatDayNumber,
  formatWeekRange,
  formatWeekdayShort,
  getISOWeekDates,
  getISOWeekKey,
  getMondayOfISOWeek,
  shiftWeekKey,
  todayKey,
} from '../lib/dates';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';
import { BLUE_ART_ASSETS, CAT_ART_ASSETS, GREEN_ART_ASSETS } from '../types/planner';
import { useAppearance } from '../lib/appearance';
import { CatStar, CoquetteBow, PawPrint } from './CoquetteBow';

interface WeeklyViewProps {
  selectedDateKey: string;
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  weeklyPlans: WeeklyPlan[];
  accentColor: string;
  softColor: string;
  savingLabel: string | null;
  onOpenDate: (dateKey: string) => void;
  onUpsertWeeklyPlan: (
    weekKey: string,
    patch: Partial<Pick<WeeklyPlan, 'focus' | 'topPriorities' | 'reflection'>>,
    debounce?: boolean
  ) => void;
  onAddTask: (
    dateKey: string,
    text: string,
    timeSlot: string,
    priority: TaskPriority,
    kind?: TaskKind,
    endTime?: string,
    recurrence?: TaskRecurrence
  ) => void;
  onToggleTask: (task: PlannerTask, targetDateKey?: string) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveOrCopyTask: (task: PlannerTask, targetDateKey: string, mode: MoveActionMode) => void;
}

export function WeeklyView({
  selectedDateKey,
  entries,
  tasks,
  weeklyPlans,
  accentColor,
  softColor,
  savingLabel,
  onOpenDate,
  onUpsertWeeklyPlan,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onMoveOrCopyTask,
}: WeeklyViewProps) {
  const { isCat, isBlue, isGreen, mascot } = useAppearance();
  const [weekKey, setWeekKey] = useState(() => getISOWeekKey(selectedDateKey));
  const [newPriority, setNewPriority] = useState('');
  const [quickTaskDraft, setQuickTaskDraft] = useState<Record<string, string>>({});

  const weekDates = useMemo(() => getISOWeekDates(getMondayOfISOWeek(weekKey)), [weekKey]);
  const plan = weeklyPlans.find((w) => w.weekKey === weekKey);
  const currentFocus = plan?.focus ?? '';
  const currentPriorities = plan?.topPriorities ?? [];
  const currentReflection = plan?.reflection ?? '';
  const today = todayKey();

  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPriority.trim();
    if (!trimmed || currentPriorities.length >= SCHEMA_LIMITS.WEEK_PRIORITIES_MAX) return;
    onUpsertWeeklyPlan(weekKey, {
      topPriorities: [...currentPriorities, trimmed.slice(0, SCHEMA_LIMITS.WEEK_PRIORITY_TEXT_MAX)],
    });
    setNewPriority('');
  };

  const handleRemovePriority = (idx: number) => {
    onUpsertWeeklyPlan(weekKey, {
      topPriorities: currentPriorities.filter((_, i) => i !== idx),
    });
  };

  const handleQuickAddTask = (e: React.FormEvent, dateKey: string) => {
    e.preventDefault();
    const text = (quickTaskDraft[dateKey] || '').trim();
    if (!text) return;
    onAddTask(dateKey, text, '', 'normal', 'task', '');
    setQuickTaskDraft((prev) => ({ ...prev, [dateKey]: '' }));
  };

  return (
    <section aria-label="ISO Monday-start weekly planner" className="w-full animate-page-in">
      {/* Header & Week Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5E564E] mb-1">
            <span className="font-mono-num">Week {weekKey.slice(-2)}</span>
            <span aria-hidden="true">·</span>
            <span>Monday start</span>
            {savingLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: accentColor }}>{savingLabel}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-lg sm:text-xl font-medium text-[#2D2430] tracking-tight">
            {formatWeekRange(weekDates)}
          </h1>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setWeekKey((wk) => shiftWeekKey(wk, -1))}
            aria-label="Previous week"
            className="bunny-chip size-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] flex items-center justify-center text-[#5A4B60] dark:text-[#D1C2B6] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132]"
          >
            <ChevronLeft className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            onClick={() => setWeekKey(getISOWeekKey(todayKey()))}
            className="bunny-chip px-2 h-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[9.5px] font-medium text-[#2D2430] dark:text-[#F3E9DF] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132] whitespace-nowrap"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => setWeekKey((wk) => shiftWeekKey(wk, 1))}
            aria-label="Next week"
            className="bunny-chip size-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] flex items-center justify-center text-[#5A4B60] dark:text-[#D1C2B6] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132]"
          >
            <ChevronRight className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* Weekly Focus & Priorities Spread — vintage stitched parchment card */}
      <div className="relative memo-stitched-cream p-5 sm:p-6 mb-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isCat ? (
          <>
            <img
              src={CAT_ART_ASSETS.cattyBigPeek}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-12 left-6 w-20 h-16 z-20 catty-perch-img"
            />
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex items-center gap-1.5 absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#161617] text-[#F7F5F0] text-[9.5px] tracking-wide font-medium z-20 whitespace-nowrap"
            >
              <span>♥</span>
              <span>Plan today for a purr-fect tomorrow</span>
              <span>♥</span>
            </span>
            <CoquetteBow className="hidden sm:block absolute -top-3.5 right-8 w-9 h-7 z-20 rotate-6" />
            <div className="hidden sm:flex pointer-events-none select-none absolute -bottom-3 right-4 w-16 h-14 items-center justify-center z-10">
              <img
                src={CAT_ART_ASSETS.cattyBox}
                alt="Black cat in a cardboard paw box"
                referrerPolicy="no-referrer"
                className="w-full h-full catty-perch-img"
              />
            </div>
          </>
        ) : isBlue ? (
          <>
            <img
              src={BLUE_ART_ASSETS.pupWrite}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-11 left-7 w-14 h-14 z-20 theme-doodle-img"
            />
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex items-center gap-1.5 absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#DCE8FA] border border-[#8A9CB4] text-[#243352] font-display italic text-[11px] font-medium z-20 whitespace-nowrap"
            >
              <span>Think Positive</span>
            </span>
            <img
              src={BLUE_ART_ASSETS.pupNap}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-7 right-6 w-20 h-9 z-20 theme-doodle-img"
            />
            <img
              src={BLUE_ART_ASSETS.stars}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -bottom-3 right-4 w-14 h-12 z-10 theme-doodle-img opacity-95"
            />
          </>
        ) : isGreen ? (
          <>
            <img
              src={GREEN_ART_ASSETS.bunnyHouseHero}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-12 left-5 w-24 h-16 z-20 theme-doodle-img"
            />
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex items-center gap-1.5 absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#4E6B33] text-white text-[9.5px] tracking-wide font-medium z-20 whitespace-nowrap"
            >
              <span>✿</span>
              <span>Plan your day · Stay focused · Make it happen</span>
              <span>✿</span>
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 right-9 w-14 h-3 washi-tape-gingham rotate-2 rounded-[1px]"
            />
            <img
              src={GREEN_ART_ASSETS.flowerTrio}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -bottom-2.5 right-4 w-16 h-8 z-10 theme-doodle-img"
            />
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 left-10 w-14 h-3 washi-tape-sage-plaid -rotate-2 rounded-[1px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 right-10 w-14 h-3 washi-tape-gingham rotate-2 rounded-[1px]"
            />
            <div className="hidden sm:flex pointer-events-none select-none absolute -bottom-2 right-3 w-14 h-14 items-center justify-center bunny-sticker-dark-safe opacity-95">
              <img
                src={mascot.stickerBouquet}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>
          </>
        )}
        <div>
          <label
            htmlFor="weekly-focus-input"
            className="memo-pennant-sage mb-2"
          >
            Weekly intention
          </label>
          <input
            id="weekly-focus-input"
            type="text"
            value={currentFocus}
            maxLength={SCHEMA_LIMITS.WEEK_FOCUS_MAX}
            onChange={(e) => onUpsertWeeklyPlan(weekKey, { focus: e.target.value }, true)}
            placeholder="One gentle theme for Monday through Sunday..."
            className="bunny-input w-full h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#96889B]"
          />

          <div className="mt-3.5">
            <label
              htmlFor="weekly-reflection-area"
              className="block text-[10px] font-medium text-[#2D2430] mb-1"
            >
              Weekly reflection
            </label>
            <textarea
              id="weekly-reflection-area"
              rows={3}
              value={currentReflection}
              maxLength={SCHEMA_LIMITS.WEEK_REFLECTION_MAX}
              onChange={(e) => onUpsertWeeklyPlan(weekKey, { reflection: e.target.value }, true)}
              placeholder="What felt steady this week? What can wait until next week?"
              className="bunny-textarea w-full p-2 text-[10px] text-[#2D2430] placeholder:text-[#96889B] resize-none"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-[#2D2430]">Top priorities</p>
            <span className="text-xs font-mono-num text-[#5E564E]">
              {currentPriorities.length}/{SCHEMA_LIMITS.WEEK_PRIORITIES_MAX}
            </span>
          </div>

          <ul className="divide-y divide-[#EFE7EE] mb-3">
            {currentPriorities.length === 0 ? (
              <li className="py-3 text-xs text-[#8A7B90]">No priorities added for this week yet.</li>
            ) : (
              currentPriorities.map((item, idx) => (
                <li key={`${idx}-${item}`} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm text-[#2D2430] flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num text-xs text-[#8A7B90] shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="truncate">{item}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePriority(idx)}
                    aria-label={`Remove priority "${item}"`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>

          {currentPriorities.length < SCHEMA_LIMITS.WEEK_PRIORITIES_MAX && (
            <form onSubmit={handleAddPriority} className="flex gap-1">
              <input
                type="text"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                maxLength={SCHEMA_LIMITS.WEEK_PRIORITY_TEXT_MAX}
                placeholder="Add a weekly priority..."
                className="bunny-input flex-1 min-w-0 h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#96889B]"
              />
              <button
                type="submit"
                className="bunny-btn h-6 px-2 text-white text-[9.5px] font-medium inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Plus className="w-2.5 h-2.5" />
                Add
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 7-Day Monday -> Sunday Columns with alternating washi tape tabs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
        {weekDates.map((dateKey, dayIdx) => {
          const dayEntry = entries.find((e) => e.dateKey === dateKey);
          const dayTasks = getTasksForDate(tasks, dateKey);
          const isToday = dateKey === today;
          const tapeClasses = [
            'washi-tape-gingham -rotate-2',
            'washi-tape-sage rotate-1',
            'washi-tape-blush -rotate-1',
            'washi-tape-sage-plaid rotate-2',
          ];

          const catDayDecor: Array<{ src: string; posClass: string; glyph: 'paw' | 'star' | 'heart' }> = [
            { src: CAT_ART_ASSETS.cattyHeadSleepy, posClass: '-top-5 left-2.5 w-11 h-8', glyph: 'heart' },
            { src: CAT_ART_ASSETS.cattyNapTop, posClass: '-top-5 left-1/2 -translate-x-1/2 w-16 h-8', glyph: 'heart' },
            { src: CAT_ART_ASSETS.cattyWedPeek, posClass: '-top-5 right-2.5 w-10 h-9', glyph: 'star' },
            { src: CAT_ART_ASSETS.cattyButtTail, posClass: '-top-7 right-3 w-9 h-12', glyph: 'heart' },
            { src: CAT_ART_ASSETS.cattySitSparkle, posClass: '-top-6 right-2 w-11 h-11', glyph: 'paw' },
            { src: CAT_ART_ASSETS.cattyTinyEyes, posClass: '-top-5 left-1/2 -translate-x-1/2 w-12 h-7', glyph: 'star' },
            { src: CAT_ART_ASSETS.cattyStretch, posClass: '-top-5 right-2.5 w-14 h-9', glyph: 'heart' },
          ];
          const catDecor = catDayDecor[dayIdx % catDayDecor.length];
          const blueDayDecor = [
            { src: BLUE_ART_ASSETS.heartsScrap, posClass: 'bottom-1 left-0 w-10 h-16 opacity-90' },
            { src: BLUE_ART_ASSETS.pupSitSmile, posClass: 'bottom-1 right-1 w-10 h-12' },
            { src: BLUE_ART_ASSETS.waveScrap, posClass: 'bottom-0 right-0 w-20 h-9 opacity-90' },
            { src: BLUE_ART_ASSETS.cloud, posClass: 'bottom-1 left-1 w-20 h-12 opacity-80' },
            { src: BLUE_ART_ASSETS.pupEarHang, posClass: '-bottom-4 right-2 w-12 h-14' },
            { src: BLUE_ART_ASSETS.stars, posClass: 'bottom-1 right-1 w-12 h-10' },
            { src: BLUE_ART_ASSETS.birdHat, posClass: 'bottom-1 left-1.5 w-8 h-9' },
          ];
          const greenDayDecor = [
            { src: GREEN_ART_ASSETS.bunnyRead, posClass: '-top-7 right-2 w-10 h-12' },
            { src: GREEN_ART_ASSETS.bunnyHoldFlower, posClass: '-top-7 right-2 w-9 h-12' },
            { src: GREEN_ART_ASSETS.orangeHouse, posClass: '-top-5 right-2 w-12 h-6' },
            { src: GREEN_ART_ASSETS.bunnySitOrange, posClass: '-top-7 right-2 w-9 h-12' },
            { src: GREEN_ART_ASSETS.tree, posClass: '-top-6 right-2 w-8 h-9' },
            { src: GREEN_ART_ASSETS.bunnyStandNotes, posClass: '-top-7 right-2 w-9 h-12' },
            { src: GREEN_ART_ASSETS.flowerTrio, posClass: '-top-4 right-2 w-12 h-6' },
          ];
          const blueDecor = blueDayDecor[dayIdx % blueDayDecor.length];
          const greenDecor = greenDayDecor[dayIdx % greenDayDecor.length];

          return (
            <div
              key={dateKey}
              className={`relative rounded-2xl p-4 pt-5 flex flex-col justify-between gap-3 ${
                isCat
                  ? `catty-card-border ${isToday ? 'ring-2 ring-[#1F1F1F] dark:ring-[#ECECE8]' : ''}`
                  : isBlue
                  ? `blue-card-frame ${isToday ? 'ring-2 ring-[#5E82B5]' : ''}`
                  : isGreen
                  ? `green-card-frame ${isToday ? 'ring-2 ring-[#EA6A20]' : ''}`
                  : `border border-dashed ${
                      isToday
                        ? 'bg-white dark:bg-[#2F2829]'
                        : 'bg-[#FFFCF6] dark:bg-[#272122] dark:border-[#4D423A]'
                    }`
              }`}
              style={{
                borderColor: !isCat && !isBlue && !isGreen && isToday ? accentColor : undefined,
              }}
            >
              {isCat ? (
                <img
                  src={catDecor.src}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className={`absolute z-10 catty-perch-img ${catDecor.posClass}`}
                />
              ) : isBlue ? (
                <img
                  src={blueDecor.src}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className={`absolute z-0 theme-doodle-img ${blueDecor.posClass}`}
                />
              ) : isGreen ? (
                <img
                  src={greenDecor.src}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className={`absolute z-10 theme-doodle-img ${greenDecor.posClass}`}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-12 h-2.5 rounded-[1px] ${
                    tapeClasses[dayIdx % tapeClasses.length]
                  }`}
                />
              )}
              <div className="relative z-10">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EFE7EE] dark:border-[#3E3536]">
                  <div>
                    <p
                      className={`text-xs font-medium inline-flex items-center gap-1 ${
                        isBlue
                          ? 'blue-pill-header px-2 py-0.5 text-[10px]'
                          : isGreen
                          ? 'green-pill-header px-2 py-0.5 text-[10px]'
                          : 'text-[#5E564E] dark:text-[#C5B4A5]'
                      }`}
                      style={!isBlue && !isGreen && isToday ? { color: accentColor } : undefined}
                    >
                      <span>{formatWeekdayShort(dateKey)}</span>
                      {isCat &&
                        (catDecor.glyph === 'paw' ? (
                          <PawPrint className="w-3 h-3" />
                        ) : catDecor.glyph === 'star' ? (
                          <CatStar className="w-3 h-3" />
                        ) : (
                          <span aria-hidden="true" className="text-[11px] leading-none">♡</span>
                        ))}
                      {isToday ? ' · Today' : ''}
                    </p>
                    <p className="font-display text-base font-medium text-[#2D2430] dark:text-[#F3E9DF] font-mono-num">
                      {formatDayNumber(dateKey)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDate(dateKey)}
                    className="bunny-chip inline-flex items-center gap-0.5 px-1.5 h-[20px] text-[9.5px] font-medium whitespace-nowrap shrink-0"
                    style={{ backgroundColor: softColor, borderColor: '#E8CDD9', color: '#2D2430' }}
                  >
                    Open
                    <ArrowUpRight className="w-2.5 h-2.5" />
                  </button>
                </div>

                {dayEntry?.title && (
                  <p className="mt-2.5 text-xs font-medium text-[#5A4B60] truncate">
                    {dayEntry.title}
                  </p>
                )}

                <ul className="mt-3 space-y-2">
                  {dayTasks.length === 0 ? (
                    <li className="text-xs text-[#9A8BA0] py-1">Open day</li>
                  ) : (
                    dayTasks.slice(0, 6).map((task) => (
                      <li key={task.id} className="group flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task, dateKey)}
                          aria-label={
                            task.completed
                              ? `Mark "${task.text}" incomplete`
                              : `Mark "${task.text}" complete`
                          }
                          className="mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0"
                          style={
                            task.completed
                              ? {
                                  backgroundColor: accentColor,
                                  borderColor: accentColor,
                                  color: '#FFFFFF',
                                }
                              : { borderColor: '#CBB8C7', backgroundColor: '#FFFFFF' }
                          }
                        >
                          {task.completed && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <span
                            className={`text-xs leading-snug block break-words ${
                              task.completed ? 'line-through text-[#9A8BA0]' : 'text-[#2D2430]'
                            }`}
                          >
                            {task.timeSlot ? `${task.timeSlot} ` : ''}
                            {task.text}
                            {isRecurringTask(task) && (
                              <Repeat
                                aria-label="Recurring task"
                                className="inline-block w-2.5 h-2.5 ml-1 -mt-0.5 opacity-80"
                                style={{ color: accentColor }}
                              />
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <MoveDataPopover
                            sourceDateKey={task.dateKey}
                            itemLabel="task"
                            copyLabel="Copy item"
                            accentColor={accentColor}
                            softColor={softColor}
                            compact
                            onConfirm={(targetDate, mode) =>
                              onMoveOrCopyTask(task, targetDate, mode)
                            }
                          />
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete "${task.text}"`}
                            className="w-7 h-7 rounded-md flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-[#A898AC] hover:text-[#A9395E] shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </li>
                    ))
                  )}
                  {dayTasks.length > 6 && (
                    <li className="text-[11px] text-[#5E564E]">
                      +{dayTasks.length - 6} more on daily page
                    </li>
                  )}
                </ul>
              </div>

              <form onSubmit={(e) => handleQuickAddTask(e, dateKey)} className="pt-2 flex gap-1">
                <input
                  type="text"
                  value={quickTaskDraft[dateKey] || ''}
                  onChange={(e) =>
                    setQuickTaskDraft((prev) => ({ ...prev, [dateKey]: e.target.value }))
                  }
                  maxLength={SCHEMA_LIMITS.TASK_TEXT_MAX}
                  placeholder="Quick task..."
                  className="bunny-input flex-1 min-w-0 h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#9A8BA0]"
                />
                <button
                  type="submit"
                  aria-label={`Add task to ${dateKey}`}
                  className="bunny-chip size-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] flex items-center justify-center text-[#5A4B60] dark:text-[#D1C2B6] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132] shrink-0"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </form>
            </div>
          );
        })}
        {isCat && (
          <div className="flex flex-col gap-3">
            <div className="catty-taupe-note p-4 text-center relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-11 h-2.5 washi-tape-gingham -rotate-2 rounded-[1px]"
              />
              <p className="font-display italic text-sm text-[#2A2520] dark:text-[#F2EDE6] leading-snug">
                Small steps<br />Big goals<br />Happy heart
              </p>
              <span aria-hidden="true" className="text-xs block mt-1">♥</span>
            </div>
            <div className="catty-chalkboard-card p-4 flex-1 flex flex-col items-center justify-center text-center gap-2 relative overflow-visible">
              <img
                src={CAT_ART_ASSETS.cattyBox}
                alt="Black cat peeking out of cardboard paw box"
                referrerPolicy="no-referrer"
                className="w-20 h-16 catty-perch-img"
              />
              <p className="font-display italic text-base text-[#F7F5F0] leading-tight">
                You&apos;ve got this
              </p>
              <span aria-hidden="true" className="inline-flex items-center gap-2 text-xs text-[#F7F5F0]/85">
                <CatStar className="w-3 h-3" />
                <span>♡</span>
                <PawPrint className="w-3 h-3" />
              </span>
            </div>
          </div>
        )}
        {isBlue && (
          <div className="blue-card-frame p-4 flex flex-col items-center justify-between text-center relative overflow-hidden">
            <span className="blue-pill-header px-3 py-0.5 text-[10px] font-medium tracking-wider uppercase w-full">
              Notes
            </span>
            <p className="font-display italic text-base text-[#243352] dark:text-[#EAF1FC] my-3 leading-snug">
              Think Positive
            </p>
            <img
              src={BLUE_ART_ASSETS.pupStand}
              alt="Standing doodle puppy"
              referrerPolicy="no-referrer"
              className="w-16 h-20 theme-doodle-img"
            />
          </div>
        )}
        {isGreen && (
          <div className="green-card-frame p-4 flex flex-col items-center justify-between text-center relative overflow-visible">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 right-5 w-12 h-3 washi-tape-gingham rotate-6 rounded-[1px]"
            />
            <span className="green-pill-orange px-3 py-0.5 text-[9.5px] font-medium tracking-wide">
              Daily Reminder
            </span>
            <p className="font-display italic text-base text-[#EA6A20] dark:text-[#FF9C5C] my-3 leading-snug">
              progress<br />
              <span className="text-[#2D3824] dark:text-[#F1EFE5] not-italic text-xs font-medium">not perfection</span>
            </p>
            <img
              src={GREEN_ART_ASSETS.bunnyFlowerStand}
              alt="Garden bunny next to orange daisy"
              referrerPolicy="no-referrer"
              className="w-16 h-20 theme-doodle-img"
            />
          </div>
        )}
      </div>
    </section>
  );
}
