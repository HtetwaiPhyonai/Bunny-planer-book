import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  ART_ASSETS,
  HABIT_CATEGORY_LABELS,
  HabitCategory,
  PlannerHabit,
  SCHEMA_LIMITS,
} from '../types/planner';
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
import { BLUE_ART_ASSETS, CAT_ART_ASSETS, GREEN_ART_ASSETS } from '../types/planner';
import { useAppearance } from '../lib/appearance';
import { PawPrint } from './CoquetteBow';

interface HabitsViewProps {
  habits: PlannerHabit[];
  accentColor: string;
  softColor: string;
  onAddHabit: (name: string, category: HabitCategory, targetPerWeek: number) => void;
  onToggleHabitDate: (habit: PlannerHabit, dateKey: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitsView({
  habits,
  accentColor,
  softColor,
  onAddHabit,
  onToggleHabitDate,
  onDeleteHabit,
}: HabitsViewProps) {
  const { isCat, isBlue, isGreen, mascot } = useAppearance();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('care');
  const [target, setTarget] = useState(5);
  const [weekKey, setWeekKey] = useState(() => getISOWeekKey(todayKey()));

  const weekKeys = useMemo(() => getISOWeekDates(getMondayOfISOWeek(weekKey)), [weekKey]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddHabit(name, category, target);
    setName('');
  };

  return (
    <section aria-label="Habit tracker" className="w-full animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs text-[#5E564E] mb-1">
            Week {weekKey.slice(-2)} · {formatWeekRange(weekKeys)} · Monday start
          </p>
          <h1 className="font-display text-lg sm:text-xl font-medium text-[#2D2430] tracking-tight">
            Gentle habits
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

      <div className="relative memo-stitched-cream overflow-visible">
        {isCat ? (
          <>
            <img
              src={CAT_ART_ASSETS.cattyBigPeek}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-11 right-8 w-16 h-14 z-20 catty-perch-img"
            />
            <span aria-hidden="true" className="hidden sm:inline-flex items-center gap-1 absolute -top-3 left-8 px-2 py-0.5 rounded-full bg-[#181818] text-[#F5F5F2] text-[9.5px] font-medium z-20 border border-[#181818]">
              <PawPrint className="w-2.5 h-2.5" />
              Purr-fect habits
            </span>
          </>
        ) : isBlue ? (
          <>
            <img
              src={BLUE_ART_ASSETS.pupSitSmile}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-10 right-8 w-12 h-14 z-20 theme-doodle-img"
            />
            <span aria-hidden="true" className="hidden sm:inline-flex items-center gap-1 absolute -top-3 left-8 px-2.5 py-0.5 rounded-full bg-[#DCE8FA] text-[#243352] text-[9.5px] font-medium z-20 border border-[#8A9CB4]">
              <span>★</span>
              Daily Habits
            </span>
          </>
        ) : isGreen ? (
          <>
            <img
              src={GREEN_ART_ASSETS.bunnyHoldFlower}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden sm:block absolute -top-11 right-8 w-12 h-14 z-20 theme-doodle-img"
            />
            <span aria-hidden="true" className="hidden sm:inline-flex items-center gap-1 absolute -top-3 left-8 px-2.5 py-0.5 rounded-full bg-[#4E6B33] text-white text-[9.5px] font-medium z-20">
              <span>✿</span>
              Self Care &amp; Habits
            </span>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 left-8 w-14 h-3 washi-tape-sage-plaid -rotate-2 z-10 rounded-[1px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 right-8 w-14 h-3 washi-tape-blush rotate-2 z-10 rounded-[1px]"
            />
          </>
        )}
        {/* Inline add habit bar */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 border-b border-dashed border-[#DFCEB8] paper-dotgrid flex flex-col lg:flex-row lg:items-center gap-2"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={SCHEMA_LIMITS.HABIT_NAME_MAX}
            placeholder="New gentle habit (e.g. Evening tea, Stretch 5m)..."
            className="bunny-input flex-1 h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#96889B]"
          />

          <div className="flex flex-wrap items-center gap-1">
            <select
              aria-label="Habit category"
              value={category}
              onChange={(e) => setCategory(e.target.value as HabitCategory)}
              className="h-6 px-2 rounded-[8px] bg-[#FFFCFD] dark:bg-[#2C2526] border border-[#EAD6E1] dark:border-[#4A3F38] text-[10px] text-[#2D2430] dark:text-[#F3E9DF] focus:outline-none focus:border-[#D17C9A]"
            >
              {(Object.keys(HABIT_CATEGORY_LABELS) as HabitCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {HABIT_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <select
              aria-label="Weekly target days"
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="h-6 px-2 rounded-[8px] bg-[#FFFCFD] dark:bg-[#2C2526] border border-[#EAD6E1] dark:border-[#4A3F38] text-[10px] text-[#2D2430] dark:text-[#F3E9DF] font-mono-num focus:outline-none focus:border-[#D17C9A]"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} / week
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="bunny-btn h-6 px-2.5 text-white text-[9.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              <Plus className="w-2.5 h-2.5" />
              Add habit
            </button>
          </div>
        </form>

        {/* Weekly tracker table (Monday -> Sunday) */}
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-[minmax(200px,1.5fr)_repeat(7,52px)_80px_48px] items-center px-6 sm:px-8 py-4 border-b border-[#EFE7EE] text-xs text-[#5E564E]">
              <span>Habit</span>
              {weekKeys.map((key) => {
                const isToday = key === todayKey();
                return (
                  <div
                    key={key}
                    className="flex flex-col items-center justify-center"
                    style={{ color: isToday ? accentColor : undefined }}
                  >
                    <span className="font-medium">{formatWeekdayShort(key)}</span>
                    <span className="font-mono-num mt-0.5">{formatDayNumber(key)}</span>
                  </div>
                );
              })}
              <span className="text-right">This week</span>
              <span className="sr-only">Actions</span>
            </div>

            {habits.length === 0 ? (
              <div className="px-6 py-8 text-center flex flex-col items-center gap-2">
                <div className={`w-20 h-16 flex items-center justify-center ${isCat || isBlue || isGreen ? '' : 'bunny-sticker-dark-safe'}`}>
                  <img
                    src={isCat ? CAT_ART_ASSETS.cattyStretch : mascot.stickerPeeking}
                    alt={
                      isCat
                        ? 'Stretching black cat'
                        : isBlue
                        ? 'Sleeping puppy'
                        : isGreen
                        ? 'Peeking garden bunny'
                        : 'Little cream bunny peeking up'
                    }
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain ${
                      isCat ? 'catty-perch-img' : isBlue || isGreen ? 'theme-doodle-img' : 'mix-blend-multiply'
                    }`}
                  />
                </div>
                <p className="text-xs text-[#7A6356] dark:text-[#C5B4A5]">
                  {isCat
                    ? 'No habits yet — stretch into one small daily ritual.'
                    : isBlue
                    ? 'No habits yet — think positive and start tiny.'
                    : isGreen
                    ? 'Progress not perfection — start one small ritual.'
                    : 'No habits added yet — start with one small ritual.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1E9EF] dark:divide-[#3E3536]">
                {habits.map((habit) => {
                  const weekDone = weekKeys.filter((k) => habit.completedDates.includes(k)).length;
                  return (
                    <div
                      key={habit.id}
                      className="grid grid-cols-[minmax(200px,1.5fr)_repeat(7,52px)_80px_48px] items-center px-6 sm:px-8 py-4 hover:bg-[#FCF9FB] dark:hover:bg-[#31292A] transition-colors"
                    >
                      <div className="min-w-0 pr-4">
                        <p className="text-sm font-medium text-[#2D2430] dark:text-[#F3E9DF] truncate">
                          {habit.name}
                        </p>
                        <p className="text-xs text-[#5E564E] mt-0.5">
                          {HABIT_CATEGORY_LABELS[habit.category]}
                        </p>
                      </div>

                      {weekKeys.map((key) => {
                        const checked = habit.completedDates.includes(key);
                        return (
                          <div key={key} className="flex justify-center">
                            <button
                              type="button"
                              onClick={() => onToggleHabitDate(habit, key)}
                              aria-label={`${habit.name} on ${key}: ${
                                checked ? 'completed' : 'not completed'
                              }`}
                              className="w-6 h-6 rounded-full border flex items-center justify-center transition-all active:scale-90"
                              style={
                                checked
                                  ? {
                                      backgroundColor: accentColor,
                                      borderColor: accentColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      backgroundColor: softColor,
                                      borderColor: '#E8CDD9',
                                      color: '#BFAEC0',
                                    }
                              }
                            >
                              {checked && <Check className="w-3 h-3" strokeWidth={2.6} />}
                            </button>
                          </div>
                        );
                      })}

                      <div className="text-right font-mono-num text-xs text-[#2D2430]">
                        {weekDone}/{habit.targetPerWeek}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit.id)}
                          aria-label={`Delete habit "${habit.name}"`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
