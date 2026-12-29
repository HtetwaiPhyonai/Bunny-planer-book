import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  ART_ASSETS,
  GOAL_CATEGORY_LABELS,
  GoalCategory,
  GoalScope,
  PlannerGoal,
  SCHEMA_LIMITS,
} from '../types/planner';
import { formatMonthYear, toMonthKey } from '../lib/dates';
import { BLUE_ART_ASSETS, CAT_ART_ASSETS, GREEN_ART_ASSETS } from '../types/planner';
import { useAppearance } from '../lib/appearance';
import { CoquetteBow, PawPrint } from './CoquetteBow';

interface GoalsViewProps {
  goals: PlannerGoal[];
  accentColor: string;
  softColor: string;
  onAddGoal: (
    scope: GoalScope,
    periodKey: string,
    title: string,
    category: GoalCategory,
    notes: string
  ) => void;
  onUpdateGoalProgress: (goal: PlannerGoal, progress: number, completed?: boolean) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalsView({
  goals,
  accentColor,
  softColor,
  onAddGoal,
  onUpdateGoalProgress,
  onDeleteGoal,
}: GoalsViewProps) {
  const { isCat, isBlue, isGreen, mascot } = useAppearance();
  const now = new Date();
  const [scope, setScope] = useState<GoalScope>('year');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('personal');
  const [notes, setNotes] = useState('');

  const periodKey = scope === 'year' ? String(year) : toMonthKey(year, month);

  const visibleGoals = useMemo(
    () => goals.filter((g) => g.scope === scope && g.periodKey === periodKey),
    [goals, scope, periodKey]
  );

  const completedCount = visibleGoals.filter((g) => g.completed).length;

  const stepPeriod = (delta: number) => {
    if (scope === 'year') {
      setYear((y) => y + delta);
    } else {
      const next = new Date(year, month + delta, 1, 12, 0, 0);
      setYear(next.getFullYear());
      setMonth(next.getMonth());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal(scope, periodKey, title, category, notes);
    setTitle('');
    setNotes('');
  };

  return (
    <section aria-label="Yearly and monthly goals" className="w-full animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5E564E] mb-1">
            <span>{scope === 'year' ? 'Yearly intentions' : 'Monthly focus'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {completedCount}/{visibleGoals.length} completed
            </span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-medium text-[#2D2430] tracking-tight">
            {scope === 'year' ? `${year} goals` : formatMonthYear(year, month)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bunny-segment flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setScope('year')}
              className="px-2.5 py-0.5 text-[10.5px] font-medium rounded-md transition-colors whitespace-nowrap"
              style={
                scope === 'year'
                  ? { backgroundColor: '#FFFFFF', color: '#2D2430', boxShadow: '0 1px 2px rgba(45,36,48,0.06)' }
                  : { color: '#5E564E' }
              }
            >
              Yearly
            </button>
            <button
              type="button"
              onClick={() => setScope('month')}
              className="px-2.5 py-0.5 text-[10.5px] font-medium rounded-md transition-colors whitespace-nowrap"
              style={
                scope === 'month'
                  ? { backgroundColor: '#FFFFFF', color: '#2D2430', boxShadow: '0 1px 2px rgba(45,36,48,0.06)' }
                  : { color: '#5E564E' }
              }
            >
              Monthly
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              aria-label={scope === 'year' ? 'Previous year' : 'Previous month'}
              className="bunny-chip size-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] flex items-center justify-center text-[#5A4B60] dark:text-[#D1C2B6] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132]"
            >
              <ChevronLeft className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              aria-label={scope === 'year' ? 'Next year' : 'Next month'}
              className="bunny-chip size-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] flex items-center justify-center text-[#5A4B60] dark:text-[#D1C2B6] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132]"
            >
              <ChevronRight className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add goal form — stitched parchment memo card */}
      <form
        onSubmit={handleSubmit}
        className="relative memo-stitched-cream p-5 sm:p-6 mb-6 flex flex-col gap-3"
      >
        {isCat ? (
          <>
            <img
              src={CAT_ART_ASSETS.cattyNapTop}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute -top-6 right-8 w-16 h-8 z-10 catty-perch-img"
            />
            <span aria-hidden="true" className="inline-flex items-center gap-1 absolute -top-2.5 left-6 px-2 py-0.5 rounded-full bg-[#161617] text-[#F5F5F2] text-[9.5px] font-medium z-10">
              <PawPrint className="w-2.5 h-2.5" />
              Big goals, tiny paws
            </span>
          </>
        ) : isBlue ? (
          <>
            <img
              src={BLUE_ART_ASSETS.pupNap}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute -top-6 right-8 w-16 h-8 z-10 theme-doodle-img"
            />
            <span aria-hidden="true" className="inline-flex items-center gap-1 absolute -top-2.5 left-6 px-2.5 py-0.5 rounded-full bg-[#DCE8FA] border border-[#8A9CB4] text-[#243352] text-[9.5px] font-medium z-10">
              <span>★</span>
              Think Positive
            </span>
          </>
        ) : isGreen ? (
          <>
            <img
              src={GREEN_ART_ASSETS.orangeHouse}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute -top-5 right-8 w-14 h-7 z-10 theme-doodle-img"
            />
            <span aria-hidden="true" className="inline-flex items-center gap-1 absolute -top-2.5 left-6 px-2.5 py-0.5 rounded-full bg-[#4E6B33] text-white text-[9.5px] font-medium z-10">
              <span>✿</span>
              Top Priorities
            </span>
          </>
        ) : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-16 h-3 washi-tape-sage-plaid -rotate-1 rounded-[1px]"
          />
        )}
        <div className="flex flex-col sm:flex-row gap-1.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={SCHEMA_LIMITS.GOAL_TITLE_MAX}
            placeholder={
              scope === 'year'
                ? `Add a ${year} goal...`
                : `Add a goal for ${formatMonthYear(year, month)}...`
            }
            className="bunny-input flex-1 h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#96889B]"
          />
          <select
            aria-label="Goal category"
            value={category}
            onChange={(e) => setCategory(e.target.value as GoalCategory)}
            className="h-6 px-2 rounded-[8px] bg-[#FFFCFD] dark:bg-[#2C2526] border border-[#EAD6E1] dark:border-[#4A3F38] text-[10px] text-[#2D2430] dark:text-[#F3E9DF] focus:outline-none focus:border-[#D17C9A]"
          >
            {(Object.keys(GOAL_CATEGORY_LABELS) as GoalCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {GOAL_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="bunny-btn h-6 px-2.5 text-white text-[9.5px] font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <Plus className="w-2.5 h-2.5" />
            Add goal
          </button>
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={SCHEMA_LIMITS.GOAL_NOTES_MAX}
          placeholder="Optional note or small milestone..."
          className="bunny-input w-full h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#96889B]"
        />
      </form>

      {/* Goals grid */}
      {visibleGoals.length === 0 ? (
        <div className="relative memo-stitched-blush p-7 text-center flex flex-col items-center gap-2">
          {isCat && <CoquetteBow className="absolute -top-3 right-6 w-9 h-7 rotate-6" />}
          <div className={`flex items-center justify-center ${isCat || isBlue || isGreen ? 'w-24 h-20 p-1' : 'w-20 h-20 rounded-full bunny-medallion-frame p-1.5'}`}>
            <img
              src={isCat ? CAT_ART_ASSETS.cattyBox : mascot.stickerHeart}
              alt={
                isCat
                  ? 'Black cat in a paw cardboard box'
                  : isBlue
                  ? 'Standing doodle puppy'
                  : isGreen
                  ? 'Garden bunny in orange dress'
                  : 'Cream bunny hugging a dusty blush heart'
              }
              referrerPolicy="no-referrer"
              className={`w-full h-full object-contain ${
                isCat ? 'catty-perch-img' : isBlue || isGreen ? 'theme-doodle-img' : 'mix-blend-multiply'
              }`}
            />
          </div>
          <p className="font-display text-sm sm:text-base font-medium text-[#4A382E] dark:text-[#F3E9DF] mt-1">
            No {scope === 'year' ? 'yearly' : 'monthly'} goals yet
          </p>
          <p className="text-xs text-[#7A6356] dark:text-[#C5B4A5]">
            Write down one gentle intention above for {periodKey}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleGoals.map((goal) => (
            <article
              key={goal.id}
              className="bg-white dark:bg-[#272122] rounded-2xl p-4 sm:p-5 border border-dashed border-[#E6CEDB] dark:border-[#4A3F38] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGoalProgress(
                          goal,
                          goal.completed ? Math.min(goal.progress, 90) : 100,
                          !goal.completed
                        )
                      }
                      aria-label={
                        goal.completed
                          ? `Mark "${goal.title}" incomplete`
                          : `Mark "${goal.title}" complete`
                      }
                      className="mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors"
                      style={
                        goal.completed
                          ? {
                              backgroundColor: accentColor,
                              borderColor: accentColor,
                              color: '#FFFFFF',
                            }
                          : { borderColor: '#D6B7C8', backgroundColor: '#FFFFFF' }
                      }
                    >
                      {goal.completed && <Check className="w-3 h-3" strokeWidth={2.8} />}
                    </button>
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-[#5E564E] mb-0.5">
                        {GOAL_CATEGORY_LABELS[goal.category]} · {goal.periodKey}
                      </p>
                      <h2
                        className={`font-display text-sm sm:text-base font-medium leading-snug ${
                          goal.completed ? 'line-through text-[#8E7F94]' : 'text-[#2D2430]'
                        }`}
                      >
                        {goal.title}
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(goal.id)}
                    aria-label={`Delete goal "${goal.title}"`}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {goal.notes && (
                  <p className="mt-3 text-sm text-[#584B5D] leading-relaxed pl-9">
                    {goal.notes}
                  </p>
                )}
              </div>

              <div className="pl-9 pt-2">
                <div className="flex items-center justify-between text-xs text-[#5E564E] mb-1.5">
                  <span>Progress</span>
                  <span className="font-mono-num text-[#2D2430] font-medium">
                    {goal.progress}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={goal.progress}
                  aria-label={`Progress for "${goal.title}"`}
                  onChange={(e) => onUpdateGoalProgress(goal, Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#F0E6EE]"
                  style={{ accentColor }}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
