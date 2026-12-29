import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  Cloud,
  CloudRain,
  Droplets,
  CornerUpRight,
  Heart,
  Plus,
  Repeat,
  Stamp,
  Star,
  Sun,
  Trash2,
  Wind,
} from 'lucide-react';
import { StickerTrayDrawer } from './StickerTrayDrawer';
import { FreeformStickerLayer } from './FreeformStickerLayer';
import { CoquetteBow, PawPrint } from './CoquetteBow';
import { useAppearance } from '../lib/appearance';
import { paperAudio } from '../lib/paperAudio';
import {
  ART_ASSETS,
  COVER_THEMES,
  CoverTheme,
  MOOD_OPTIONS,
  MoodType,
  PlannerEntry,
  PlannerTask,
  RECURRENCE_OPTIONS,
  SCHEMA_LIMITS,
  STICKER_OPTIONS,
  StickerType,
  TaskKind,
  TaskPriority,
  TaskRecurrence,
  WEATHER_OPTIONS,
  WeatherType,
} from '../types/planner';
import {
  getRolloverCandidates,
  getTasksForDate,
  isRecurringTask,
  normalizeRecurrence,
} from '../lib/taskRecurrence';
import {
  daysInYear,
  formatLongDate,
  formatShortDate,
  getDayOfYear,
  getISOWeekKey,
  relativeDayLabel,
  shiftDateKey,
  yearFromDateKey,
} from '../lib/dates';
import { getMastheadForDateKey } from '../lib/seasonalTheme';
import { useLiquidSurface } from './LiquidSurfaceController';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';
import { WeatherParticleLayer } from './PaperCutPoster';
import { Interactive3DBook } from './Interactive3DBook';
import {
  DEEP_NOTE_MAX,
  SHORT_NOTE_MAX,
  composeDailyNote,
  parseDailyNote,
} from '../lib/noteFormat';

interface DailySpreadProps {
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  bookMode: 'edit' | 'read';
  onBookModeChange: (mode: 'edit' | 'read') => void;
  entry: PlannerEntry | undefined;
  allEntryDateKeys: Set<string>;
  tasks: PlannerTask[];
  coverTheme: CoverTheme;
  accentColor: string;
  softColor: string;
  ribbonColor: string;
  plannerTitle?: string;
  ownerName?: string;
  motto?: string;
  savingLabel: string | null;
  onUpsertEntry: (
    dateKey: string,
    patch: Partial<
      Pick<
        PlannerEntry,
        'title' | 'mood' | 'weather' | 'note' | 'gratitude' | 'sticker' | 'waterCups' | 'isMemory' | 'placedStickers'
      >
    >,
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
  onRolloverTasks?: (tasksToMove: PlannerTask[], targetDateKey: string) => void;
  onMoveOrCopyEntry: (entry: PlannerEntry, targetDateKey: string, mode: MoveActionMode) => void;
  onOpenBookmarks?: () => void;
}

const WEATHER_ICONS: Record<WeatherType, typeof Sun> = {
  sunny: Sun,
  cloudy: Cloud,
  rainy: CloudRain,
  breezy: Wind,
};

const PRIORITY_LABEL: Record<TaskPriority, { text: string; className: string }> = {
  gentle: { text: 'Gentle', className: 'text-[#3E7B61]' },
  normal: { text: 'Routine', className: 'text-[#5E564E]' },
  important: { text: 'Priority', className: 'text-[#A9395E] font-semibold' },
};

function DisclosureSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <section className="planner-disclosure bunny-disclosure-box">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-[24px] w-full items-center justify-between gap-2 px-2 py-0.5 text-left text-[10px] font-medium text-[#2D2430] rounded-lg hover:bg-[#FAF1F5] transition-colors"
      >
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block w-3 h-3 rounded-full bg-[#FBEAF1] border border-[#E5C6D6] text-[8px] leading-[10px] text-center text-[#B87290]">
            ♡
          </span>
          {title}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`w-3.5 h-3.5 shrink-0 text-[#8D6E7F] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        id={contentId}
        className="planner-disclosure-content"
        data-open={open}
        aria-hidden={!open}
        inert={!open}
      >
        <div>
          <div className="px-3 pb-3">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function DailySpread({
  selectedDateKey,
  onSelectDateKey,
  bookMode,
  onBookModeChange,
  entry,
  allEntryDateKeys,
  tasks,
  coverTheme,
  accentColor,
  softColor,
  ribbonColor,
  plannerTitle,
  ownerName,
  motto,
  savingLabel,
  onUpsertEntry,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onMoveOrCopyTask,
  onRolloverTasks,
  onMoveOrCopyEntry,
  onOpenBookmarks,
}: DailySpreadProps) {
  const [mobilePage, setMobilePage] = useState<'left' | 'right'>('left');
  const [leftTab, setLeftTab] = useState<TaskKind>('task');
  const [taskText, setTaskText] = useState('');
  const [priorityDraft, setPriorityDraft] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [endTime, setEndTime] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [dismissedRolloverDate, setDismissedRolloverDate] = useState<string | null>(null);
  const [stickerDrawerOpen, setStickerDrawerOpen] = useState(false);
  const shortNoteRef = useRef<HTMLTextAreaElement | null>(null);
  const deepNoteRef = useRef<HTMLTextAreaElement | null>(null);

  const { pageFlipDir, pageFlipId, triggerPageFlip } = useLiquidSurface();

  const selectedYear = yearFromDateKey(selectedDateKey);
  const dayOfYear = getDayOfYear(selectedDateKey);
  const totalYearDays = daysInYear(selectedYear);
  const isoWeekKey = getISOWeekKey(selectedDateKey);
  const masthead = useMemo(
    () => getMastheadForDateKey(selectedDateKey, coverTheme),
    [selectedDateKey, coverTheme]
  );
  const activeCoverMeta = useMemo(
    () => COVER_THEMES.find((t) => t.id === coverTheme) || COVER_THEMES[0],
    [coverTheme]
  );
  const prevDateKey = shiftDateKey(selectedDateKey, -1);
  const nextDateKey = shiftDateKey(selectedDateKey, 1);

  const flipToDate = (nextDateKey: string) => {
    if (nextDateKey === selectedDateKey) return;
    triggerPageFlip(nextDateKey > selectedDateKey ? 'forward' : 'backward');
    onSelectDateKey(nextDateKey);
  };

  const currentTitle = entry?.title ?? '';
  const currentNote = entry?.note ?? '';
  const { shortNote, deepNote } = useMemo(() => parseDailyNote(currentNote), [currentNote]);
  const currentGratitude = entry?.gratitude ?? '';
  const currentMood: MoodType = entry?.mood ?? 'cozy';
  const currentWeather: WeatherType = entry?.weather ?? 'sunny';
  const currentSticker: StickerType = entry?.sticker ?? 'tea';
  const currentWater = entry?.waterCups ?? 0;
  const isMemory = Boolean(entry?.isMemory);

  // Auto-grow Short & Deep note textareas so the diary page scrolls cleanly in one single flow
  useEffect(() => {
    const el = shortNoteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(160, Math.max(68, el.scrollHeight))}px`;
  }, [shortNote, bookMode, mobilePage, selectedDateKey]);

  useEffect(() => {
    const el = deepNoteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(320, Math.max(156, el.scrollHeight))}px`;
  }, [deepNote, bookMode, mobilePage, selectedDateKey]);

  const { isCat, isBlue, isGreen, mascot } = useAppearance();
  const moodMeta = MOOD_OPTIONS.find((m) => m.id === currentMood) || MOOD_OPTIONS[2];
  const weatherMeta = WEATHER_OPTIONS.find((w) => w.id === currentWeather) || WEATHER_OPTIONS[0];
  const baseStickerMeta = STICKER_OPTIONS.find((s) => s.id === currentSticker) || STICKER_OPTIONS[0];
  const stickerMeta = {
    ...baseStickerMeta,
    label: mascot.stickerLabels[baseStickerMeta.id],
    src: mascot.getStickerSrc(baseStickerMeta.id),
  };

  const dailyParticleType =
    currentWeather === 'rainy'
      ? 'drizzle'
      : currentWeather === 'breezy'
      ? masthead.theme.seasonName === 'Autumn'
        ? 'leaves'
        : masthead.theme.seasonName === 'Winter'
        ? 'snow'
        : 'petals'
      : currentWeather === 'cloudy'
      ? masthead.theme.seasonName === 'Winter'
        ? 'frost'
        : 'dew'
      : masthead.theme.particleType;

  const dayAllItems = useMemo(
    () => getTasksForDate(tasks, selectedDateKey),
    [tasks, selectedDateKey]
  );

  const rolloverCandidates = useMemo(
    () => getRolloverCandidates(tasks, selectedDateKey, 7),
    [tasks, selectedDateKey]
  );
  const showRolloverBanner =
    Boolean(onRolloverTasks) &&
    leftTab === 'task' &&
    bookMode === 'edit' &&
    rolloverCandidates.length > 0 &&
    dismissedRolloverDate !== selectedDateKey;

  const dayTasks = useMemo(
    () => dayAllItems.filter((t) => t.kind !== 'schedule'),
    [dayAllItems]
  );

  const daySchedule = useMemo(
    () =>
      dayAllItems
        .filter((t) => t.kind === 'schedule')
        .slice()
        .sort((a, b) => (a.timeSlot || '99:99').localeCompare(b.timeSlot || '99:99')),
    [dayAllItems]
  );

  const activeItems = leftTab === 'schedule' ? daySchedule : dayTasks;
  const completedCount = dayTasks.filter((t) => t.completed).length;
  const topPriorities = useMemo(
    () => dayTasks.filter((t) => t.priority === 'important').slice(0, 3),
    [dayTasks]
  );

  const handlePrioritySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!priorityDraft.trim() || topPriorities.length >= 3) return;
    onAddTask(selectedDateKey, priorityDraft.trim(), '', 'important', 'task', '', 'none');
    setPriorityDraft('');
  };

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskText.trim()) return;
    onAddTask(
      selectedDateKey,
      taskText,
      timeSlot,
      priority,
      leftTab,
      leftTab === 'schedule' ? endTime : '',
      leftTab === 'task' ? recurrence : 'none'
    );
    setTaskText('');
    setTimeSlot('');
    setEndTime('');
    setPriority('normal');
    setRecurrence('none');
  };

  const flipClass =
    pageFlipDir === 'forward'
      ? 'animate-flip-forward'
      : pageFlipDir === 'backward'
      ? 'animate-flip-backward'
      : 'animate-page-in';

  return (
    <section aria-label="Daily planner book spread" className="mx-auto w-full max-w-[1180px]">
      {/* Mobile / Tablet pocket-diary page switcher (desktop shows both pages side-by-side) */}
      <div className="lg:hidden mb-2 flex items-center gap-1 p-1 rounded-2xl bg-white/95 border border-[#E5DAE2]">
        <button
          type="button"
          onClick={() => setMobilePage('left')}
          aria-pressed={mobilePage === 'left'}
          className="flex-1 h-6 rounded-xl text-[10px] font-medium transition-colors whitespace-nowrap"
          style={
            mobilePage === 'left'
              ? { backgroundColor: softColor, color: '#2D2430' }
              : { color: '#5E564E' }
          }
        >
          Left · Plan ({dayTasks.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePage('right')}
          aria-pressed={mobilePage === 'right'}
          className="flex-1 h-6 rounded-xl text-[10px] font-medium transition-colors whitespace-nowrap"
          style={
            mobilePage === 'right'
              ? { backgroundColor: softColor, color: '#2D2430' }
              : { color: '#5E564E' }
          }
        >
          Right · Notes {shortNote || deepNote ? '· •' : ''}
        </button>
      </div>

      {/* Physical 3D open planner book with press/click hand page-rolling */}
      <Interactive3DBook
        contentKey={`${selectedDateKey}-${bookMode}-${pageFlipId}`}
        coverColor={activeCoverMeta.accent}
        spineColor={activeCoverMeta.spine}
        ribbonColor={ribbonColor}
        accentColor={accentColor}
        prevLabel={formatShortDate(prevDateKey)}
        nextLabel={formatShortDate(nextDateKey)}
        folioLabel={`Day ${dayOfYear} of ${totalYearDays}`}
        plannerTitle={plannerTitle}
        ownerName={ownerName}
        coverYear={selectedYear}
        motto={motto}
        isReaderMode={bookMode === 'read'}
        onTurnPrev={() => flipToDate(prevDateKey)}
        onTurnNext={() => flipToDate(nextDateKey)}
      >
        <div className={`relative h-full rounded-[14px] overflow-hidden ${flipClass}`}>
          {/* Hanging Bookmark Ribbon tab at top of open spread */}
          <button
            type="button"
            onClick={() => onOpenBookmarks?.()}
            title={isMemory ? 'Bookmarked page — view all bookmarks' : 'Open bookmark ribbons & quick search'}
            aria-label={isMemory ? 'Bookmarked page, view all ribbons' : 'Open bookmark ribbons and quick search'}
            className="hidden sm:flex items-end justify-center absolute -top-0.5 right-10 z-40 w-5 h-7 rounded-b-sm shadow-xs transition-transform duration-200 hover:translate-y-0.5 focus-visible:outline-2"
            style={{
              backgroundColor: isMemory ? ribbonColor : 'var(--app-border)',
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
              opacity: isMemory ? 1 : 0.72,
            }}
          >
            <span className="sr-only">Bookmarks</span>
          </button>

          {/* Interactive freeform draggable / resizable / rotatable sticker layer */}
          <FreeformStickerLayer
            stickers={entry?.placedStickers || []}
            editable={bookMode === 'edit'}
            onChange={(next) => onUpsertEntry(selectedDateKey, { placedStickers: next })}
          />

          {/* Seasonal watercolor wash & dynamic weather particles along the top of the open spread */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 rounded-t-[14px] overflow-hidden z-0"
            style={{ background: masthead.washGradient }}
          >
            <WeatherParticleLayer
              particleType={dailyParticleType}
              accentHex={masthead.accentHex}
              dense={false}
            />
          </div>

          {/* Edge-click page turn hotspots in Reader Mode */}
          {bookMode === 'read' && (
            <>
              <button
                type="button"
                onClick={() => flipToDate(shiftDateKey(selectedDateKey, -1))}
                aria-label="Turn to previous day"
                className="hidden lg:flex items-center justify-start pl-3 group absolute inset-y-0 left-0 w-16 z-20 bg-gradient-to-r from-[#2D2430]/[0.03] to-transparent opacity-0 hover:opacity-100 transition-opacity"
              >
                <span className="w-8 h-8 rounded-full bg-white/90 border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] shadow-sm">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => flipToDate(shiftDateKey(selectedDateKey, 1))}
                aria-label="Turn to next day"
                className="hidden lg:flex items-center justify-end pr-3 group absolute inset-y-0 right-0 w-16 z-20 bg-gradient-to-l from-[#2D2430]/[0.03] to-transparent opacity-0 hover:opacity-100 transition-opacity"
              >
                <span className="w-8 h-8 rounded-full bg-white/90 border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] shadow-sm">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </>
          )}

          {bookMode === 'read' ? (
            /* ================= READER SPREAD MODE ================= */
            <div className="relative z-10 grid h-full grid-cols-1 lg:grid-cols-2">
              {/* LEFT READER PAGE: Date Masthead, Marginalia, Clean Agenda & Tasks */}
              <div
                data-book-scroll="true"
                className={`min-h-0 h-full book-page-scroll p-4 sm:p-5 pb-4 sm:pb-14 ps-6 pe-6 book-page-face lg:pr-12 rounded-[14px] lg:rounded-r-none lg:rounded-l-[14px] flex-col justify-between gap-4 paper-dotgrid ${
                  mobilePage === 'left' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-[#5E564E] tracking-wide mb-2">
                    <span>{masthead.code} · {masthead.numeral}</span>
                    <span aria-hidden="true">/</span>
                    <span>{masthead.seasonLabel}</span>
                    <span aria-hidden="true">/</span>
                    <span>D{dayOfYear} of {totalYearDays}</span>
                  </div>

                  <h1
                    className={`font-display text-lg sm:text-xl leading-tight text-[#2D2430] text-balance ${masthead.titleClass}`}
                  >
                    {formatLongDate(selectedDateKey)}
                  </h1>

                  {/* Subtle Reader marginalia strip */}
                  <div className="mt-3 pt-3 border-t border-[#ECE2EA] grid grid-cols-2 gap-3 text-xs text-[#5E564E]">
                    <div>
                      <span className="block text-[10px] font-mono-num text-[#8C7C92]">
                        ATMOSPHERE
                      </span>
                      <span className="mt-0.5 block text-[#2D2430]">
                        {moodMeta.label} · {weatherMeta.label}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono-num text-[#8C7C92]">
                        HYDRATION &amp; WEEK
                      </span>
                      <span className="mt-0.5 block text-[#2D2430] font-mono-num">
                        {currentWater}/8 cups · {isoWeekKey.slice(-3)}
                      </span>
                    </div>
                  </div>

                  {/* Schedule timeline read-only */}
                  {daySchedule.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[11px] font-mono-num text-[#8C7C92] mb-2.5">
                        Daily schedule
                      </p>
                      <ul className="space-y-1.5">
                        {daySchedule.map((item) => (
                          <li key={item.id} className="flex items-baseline gap-3 text-sm">
                            <span className="font-mono-num text-xs text-[#5E564E] w-24 shrink-0">
                              {item.timeSlot
                                ? item.endTime
                                  ? `${item.timeSlot}–${item.endTime}`
                                  : item.timeSlot
                                : 'Anytime'}
                            </span>
                            <span
                              className={
                                item.completed
                                  ? 'line-through text-[#8E7F94]'
                                  : 'text-[#2D2430]'
                              }
                            >
                              {item.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Tasks read-only */}
                  <div className="mt-4">
                    <p className="text-[11px] font-mono-num text-[#8C7C92] mb-2.5">
                      Notes &amp; to-dos · {completedCount}/{dayTasks.length}
                    </p>
                    {dayTasks.length === 0 ? (
                      <p className="text-sm italic font-display text-[#8E7F94]">
                        An open, unhurried page.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {dayTasks.map((task) => (
                          <li key={task.id} className="flex items-start gap-2.5 text-xs">
                            <span
                              className="mt-1.5 w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor: task.completed ? accentColor : 'transparent',
                                border: task.completed ? 'none' : '1.5px solid #BFAEC0',
                              }}
                            />
                            <div className="min-w-0">
                              <span
                                className={
                                  task.completed
                                    ? 'line-through text-[#8E7F94]'
                                    : 'text-[#2D2430]'
                                }
                              >
                                {task.text}
                              </span>
                              {task.timeSlot && (
                                <span className="ml-2 font-mono-num text-xs text-[#8A7B90]">
                                  {task.timeSlot}
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Left folio footer */}
                <div className="pt-3 border-t border-[#EFE7EE] flex items-center justify-between text-[11px] font-mono-num text-[#8A7B90]">
                  <span>p. {dayOfYear}a · {formatShortDate(selectedDateKey)}</span>
                  <span>{isoWeekKey}</span>
                </div>
              </div>

              {/* RIGHT READER PAGE: Storybook Journal Spread & Bunny Illustration */}
              <div
                data-book-scroll="true"
                className={`min-h-0 h-full book-page-scroll p-4 sm:p-5 ps-6 pe-6 book-page-face lg:pl-12 rounded-[14px] lg:rounded-l-none lg:rounded-r-[14px] bg-white dark:bg-[#262022] flex-col justify-between gap-4 ${
                  mobilePage === 'right' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-[11px] font-mono-num text-[#8A7B90] dark:text-[#C5B4A5]">
                      {isMemory ? 'Bookmarked memory' : 'Journal reflection'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onBookModeChange('edit')}
                      className="text-xs font-medium text-[#5E564E] hover:text-[#2D2430] dark:text-[#D9CBBF] dark:hover:text-[#F8F1E7] underline underline-offset-4"
                    >
                      Edit page
                    </button>
                  </div>

                  <h2 className="font-display text-base sm:text-lg italic font-normal text-[#2D2430] dark:text-[#F3E9DF] leading-snug text-balance">
                    {currentTitle || 'Untitled page'}
                  </h2>

                  {shortNote && (
                    <div
                      className="mt-3 px-3 py-2 rounded-xl border border-[#EFE6EC]"
                      style={{ backgroundColor: softColor }}
                    >
                      <p className="text-[10px] font-mono-num uppercase tracking-wider text-[#7D6C7C] mb-1">
                        Short note
                      </p>
                      <p className="font-display italic text-[15px] leading-relaxed text-[#2D2430]">
                        {shortNote}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 paper-ruled min-h-[120px] py-1">
                    {deepNote ? (
                      <p className="text-[15px] leading-[32px] text-[#2D2430] whitespace-pre-wrap">
                        {deepNote}
                      </p>
                    ) : (
                      <p className="text-[15px] leading-[32px] italic text-[#9A8BA0]">
                        No reflection written yet.
                      </p>
                    )}
                  </div>

                  {currentGratitude && (
                    <div className="mt-5 pt-3 border-t border-dashed border-[var(--app-border)]">
                      <p className="text-[10px] font-mono-num uppercase tracking-wider text-[var(--app-ink-muted)] mb-1 flex items-center gap-1">
                        <Heart className="w-2.5 h-2.5" style={{ color: accentColor }} />
                        <span>Grateful for</span>
                      </p>
                      <p className="font-display italic text-sm text-[var(--app-ink)]">
                        “{currentGratitude}”
                      </p>
                    </div>
                  )}

                  {entry?.placedStickers && entry.placedStickers.length > 0 && (
                    <p className="mt-4 pt-2 border-t border-dashed border-[var(--app-border)] text-[10px] text-[var(--app-ink-muted)] font-mono-num">
                      {entry.placedStickers.length} sticker{entry.placedStickers.length === 1 ? '' : 's'} placed on spread
                    </p>
                  )}

                  <div className="mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setStickerDrawerOpen(true)}
                      className="bunny-chip inline-flex items-center gap-1 px-2.5 h-6 border-[#DFD2DC] bg-[#FAF5F7] text-[10px] font-medium text-[#2D2430] hover:bg-[#F2E8EE] transition-all shadow-xs"
                    >
                      <Stamp className="w-3 h-3" style={{ color: accentColor }} />
                      <span>Stickers &amp; Stamps</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#EFE7EE] flex items-end justify-between gap-2">
                  <div className="text-[11px] font-mono-num text-[#8A7B90]">
                    <p>{stickerMeta.label}</p>
                    <p className="mt-0.5">p. {dayOfYear}b · {selectedYear}</p>
                  </div>

                  {stickerMeta.src && (
                    <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-white bunny-sticker-dark-safe">
                      <img
                        src={stickerMeta.src}
                        alt={`${stickerMeta.label} ${isCat ? 'cat' : 'bunny'} illustration`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* ================= EDIT SPREAD MODE ================= */
            <div className="relative z-10 grid h-full grid-cols-1 lg:grid-cols-2">
              {/* LEFT PAGE: Day-of-Year + Tasks / Daily Schedule */}
              <div
                data-book-scroll="true"
                className={`min-h-0 h-full book-page-scroll p-4 sm:p-5 pb-4 sm:pb-14 ps-6 pe-6 book-page-face lg:pr-12 rounded-[14px] lg:rounded-r-none lg:rounded-l-[14px] flex-col justify-between gap-4 paper-dotgrid ${
                  mobilePage === 'left' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E564E] mb-1.5">
                    <span>{relativeDayLabel(selectedDateKey)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      Day {dayOfYear} of {totalYearDays}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{masthead.seasonLabel}</span>
                    {savingLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: accentColor }}>{savingLabel}</span>
                      </>
                    )}
                  </div>

                  <h1
                    className={`font-display text-base sm:text-[17px] text-[#2D2430] text-balance ${masthead.titleClass}`}
                  >
                    {formatLongDate(selectedDateKey)}
                  </h1>

                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--app-ink-muted)]">
                    <span className="font-mono-num">
                      {completedCount}/{dayTasks.length} tasks done
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{daySchedule.length} blocks</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{currentWater}/8 water</span>
                  </div>

                  {/* Compact Top 3 Priorities Card (synced with important tasks) */}
                  <div className="mt-2.5 rounded-xl border border-dashed border-[var(--app-border)] bg-[var(--app-paper)]/80 px-2.5 py-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="memo-pennant-sage inline-flex items-center gap-1 text-[9px] font-medium">
                        <Star className="w-2.5 h-2.5" />
                        <span>Top 3 Priorities</span>
                      </span>
                      <span className="text-[9.5px] font-mono-num text-[var(--app-ink-muted)]">
                        {topPriorities.filter((t) => t.completed).length}/{Math.max(topPriorities.length, 3)}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {topPriorities.map((task, idx) => (
                        <div key={task.id} className="group flex items-center gap-1.5 text-[10px]">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task, selectedDateKey)}
                            aria-label={task.completed ? `Uncheck ${task.text}` : `Complete ${task.text}`}
                            className="size-4 rounded-full flex items-center justify-center text-[8.5px] font-mono-num font-semibold shrink-0 transition-colors"
                            style={
                              task.completed
                                ? { backgroundColor: accentColor, color: '#FFFFFF' }
                                : { backgroundColor: softColor, color: 'var(--app-ink)', border: '1px solid var(--app-border)' }
                            }
                          >
                            {task.completed ? <Check className="w-2.5 h-2.5" strokeWidth={3} /> : idx + 1}
                          </button>
                          <span
                            className={`flex-1 min-w-0 truncate ${
                              task.completed
                                ? 'line-through text-[var(--app-ink-muted)]'
                                : 'text-[var(--app-ink)] font-medium'
                            }`}
                          >
                            {task.text}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Remove priority ${task.text}`}
                            className="size-4 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 text-[var(--app-ink-muted)] hover:text-[#B94A60]"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {topPriorities.length < 3 && (
                        <form onSubmit={handlePrioritySubmit} className="flex items-center gap-1 pt-0.5">
                          <span className="size-4 rounded-full flex items-center justify-center text-[8.5px] font-mono-num border border-dashed border-[var(--app-border)] text-[var(--app-ink-muted)] shrink-0">
                            {topPriorities.length + 1}
                          </span>
                          <input
                            type="text"
                            value={priorityDraft}
                            onChange={(e) => setPriorityDraft(e.target.value)}
                            maxLength={SCHEMA_LIMITS.TASK_TEXT_MAX}
                            placeholder={`Add priority #${topPriorities.length + 1}...`}
                            className="flex-1 min-w-0 bg-transparent border-b border-dashed border-[var(--app-border)] text-[10px] text-[var(--app-ink)] placeholder:text-[var(--app-ink-muted)]/75 focus:outline-none focus:border-[var(--app-accent)] py-0.5"
                          />
                        </form>
                      )}
                    </div>
                  </div>

                  {/* Tasks vs Daily Schedule cute slim segmented switch */}
                  <div className="mt-2 flex items-center gap-0.5 bunny-segment w-fit">
                    <button
                      type="button"
                      onClick={() => setLeftTab('task')}
                      className={`px-2 py-[2px] text-[9.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        leftTab === 'task'
                          ? 'bg-white dark:bg-[#3A3031] text-[#2D2430] dark:text-[#F3E9DF] shadow-xs border border-[#EED9E4] dark:border-[#564943]'
                          : 'text-[#6A5A68] dark:text-[#C5B4A5] hover:text-[#2D2430] dark:hover:text-[#F3E9DF] border border-transparent'
                      }`}
                    >
                      Tasks ({dayTasks.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab('schedule')}
                      className={`px-2 py-[2px] text-[9.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        leftTab === 'schedule'
                          ? 'bg-white dark:bg-[#3A3031] text-[#2D2430] dark:text-[#F3E9DF] shadow-xs border border-[#EED9E4] dark:border-[#564943]'
                          : 'text-[#6A5A68] dark:text-[#C5B4A5] hover:text-[#2D2430] dark:hover:text-[#F3E9DF] border border-transparent'
                      }`}
                    >
                      Schedule ({daySchedule.length})
                    </button>
                  </div>

                  {/* Inline compact petite bunny quick-add form */}
                  <form
                    onSubmit={handleTaskSubmit}
                    className="mt-2 pt-2 border-t border-dashed border-[#EAD5E1] flex flex-col gap-1.5"
                  >
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={taskText}
                        onChange={(e) => setTaskText(e.target.value)}
                        maxLength={SCHEMA_LIMITS.TASK_TEXT_MAX}
                        placeholder={
                          leftTab === 'schedule'
                            ? 'Add a time block...'
                            : 'Add a task for today...'
                        }
                        className="flex-1 min-w-0 h-6 px-2 text-[10px] text-[#2D2430] placeholder:text-[#A48FA0] bunny-input"
                      />
                      <button
                        type="submit"
                        className="h-6 px-2 text-white text-[10px] font-medium inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 bunny-btn"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Plus className="w-2.5 h-2.5" />
                        Add
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <input
                        type="text"
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        maxLength={SCHEMA_LIMITS.TASK_TIME_MAX}
                        placeholder={leftTab === 'schedule' ? 'Start (09:00)' : 'Time (opt)'}
                        className="w-24 sm:w-28 h-[22px] px-2 text-[9.5px] text-[#2D2430] font-mono-num placeholder:font-sans placeholder:text-[#A48FA0] bunny-input"
                      />
                      {leftTab === 'schedule' && (
                        <input
                          type="text"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          maxLength={SCHEMA_LIMITS.TASK_TIME_MAX}
                          placeholder="End (10:30)"
                          className="w-20 h-[22px] px-2 text-[9.5px] text-[#2D2430] font-mono-num placeholder:font-sans placeholder:text-[#A48FA0] bunny-input"
                        />
                      )}
                      <div className="flex items-center gap-0.5 bunny-segment">
                        {(['gentle', 'normal', 'important'] as TaskPriority[]).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPriority(p)}
                            className={`px-1.5 py-[1px] text-[9.5px] rounded-md transition-all whitespace-nowrap shrink-0 ${
                              priority === p
                                ? 'bg-white dark:bg-[#3A3031] text-[#2D2430] dark:text-[#F3E9DF] font-medium shadow-xs border border-[#EED9E4] dark:border-[#564943]'
                                : 'text-[#6A5A68] dark:text-[#C5B4A5] hover:text-[#2D2430] dark:hover:text-[#F3E9DF] border border-transparent'
                            }`}
                          >
                            {PRIORITY_LABEL[p].text}
                          </button>
                        ))}
                      </div>
                      {leftTab === 'task' && (
                        <label className="inline-flex items-center gap-1 text-[9.5px] text-[#6A5A68] dark:text-[#C5B4A5]">
                          <Repeat className="w-2.5 h-2.5 shrink-0" style={{ color: recurrence !== 'none' ? accentColor : undefined }} />
                          <select
                            aria-label="Task repeat schedule"
                            value={recurrence}
                            onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                            className="h-[22px] px-1.5 rounded-md text-[9.5px] text-[#2D2430] dark:text-[#F3E9DF] bunny-input cursor-pointer"
                          >
                            {RECURRENCE_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.shortLabel}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  </form>

                  {/* Rollover prompt for recent unfinished one-time tasks */}
                  {showRolloverBanner && (
                    <div
                      className="mt-2.5 rounded-xl border border-dashed px-2.5 py-2 flex flex-wrap items-center justify-between gap-2"
                      style={{ backgroundColor: softColor, borderColor: `${accentColor}55` }}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] text-[#2D2430]">
                        <CornerUpRight className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                        <span className="truncate">
                          <span className="font-semibold font-mono-num">{rolloverCandidates.length}</span>{' '}
                          unfinished {rolloverCandidates.length === 1 ? 'task' : 'tasks'} from past days
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onRolloverTasks?.(rolloverCandidates, selectedDateKey);
                            setDismissedRolloverDate(selectedDateKey);
                          }}
                          className="h-6 px-2.5 rounded-lg text-[10px] font-medium text-white whitespace-nowrap transition-opacity hover:opacity-90"
                          style={{ backgroundColor: accentColor }}
                        >
                          Roll over
                        </button>
                        <button
                          type="button"
                          onClick={() => setDismissedRolloverDate(selectedDateKey)}
                          aria-label="Dismiss rollover suggestion"
                          className="h-6 w-6 rounded-lg text-[11px] text-[#6A5A68] hover:bg-white/70 flex items-center justify-center"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active List with Move to... popover */}
                  <div className="mt-3 divide-y divide-[#EFE7EE] dark:divide-[#3E3536]">
                    {activeItems.length === 0 ? (
                      <div className="py-5 flex flex-col items-center justify-center text-center gap-1.5">
                        <div className={`relative w-24 h-16 flex items-center justify-center ${isCat || isBlue || isGreen ? '' : 'bunny-sticker-dark-safe'}`}>
                          <img
                            src={mascot.stickerDaisyNap}
                            alt={
                              isCat
                                ? 'Cozy black cat inside a paw cardboard box'
                                : isBlue
                                ? 'Sleepy puppy lounging peacefully'
                                : isGreen
                                ? 'Garden bunny reading a book'
                                : 'Sleepy lop-eared bunny resting on daisies'
                            }
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-contain select-none pointer-events-none ${
                              isCat ? 'catty-perch-img' : isBlue || isGreen ? 'theme-doodle-img' : 'mix-blend-multiply opacity-95'
                            }`}
                          />
                        </div>
                        <p className="text-[11px] font-medium text-[#7A6356] dark:text-[#C5B4A5] inline-flex items-center gap-1">
                          {isCat && <PawPrint className="w-3 h-3" />}
                          {isBlue && <span className="text-[#5E82B5]">★</span>}
                          {isGreen && <span className="text-[#EA6A20]">✿</span>}
                          {leftTab === 'schedule'
                            ? isCat
                              ? 'No time blocks planned yet — nap time!'
                              : isBlue
                              ? 'Open clouds ahead — no blocks yet.'
                              : isGreen
                              ? 'Plan your day — add a time block.'
                              : 'No time blocks planned yet.'
                            : isCat
                            ? 'Purr-fectly quiet page.'
                            : isBlue
                            ? 'Think positive — clear sky page.'
                            : isGreen
                            ? 'Progress not perfection — quiet garden page.'
                            : 'No tasks yet — enjoy a cozy page.'}
                        </p>
                      </div>
                    ) : (
                      activeItems.map((task) => {
                        const pMeta = PRIORITY_LABEL[task.priority];
                        const rangeText =
                          leftTab === 'schedule' && task.timeSlot
                            ? task.endTime
                              ? `${task.timeSlot} – ${task.endTime}`
                              : task.timeSlot
                            : task.timeSlot;

                        const recurring = isRecurringTask(task);
                        const recLabel = recurring
                          ? RECURRENCE_OPTIONS.find((o) => o.id === normalizeRecurrence(task.recurrence))?.shortLabel
                          : null;

                        return (
                          <div
                            key={task.id}
                            className="group flex items-start gap-2.5 py-2 min-h-[42px]"
                          >
                            <button
                              type="button"
                              onClick={() => onToggleTask(task, selectedDateKey)}
                              aria-label={
                                task.completed
                                  ? `Mark "${task.text}" incomplete`
                                  : `Mark "${task.text}" complete`
                              }
                              className="mt-0.5 size-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
                              style={
                                task.completed
                                  ? {
                                      backgroundColor: accentColor,
                                      borderColor: accentColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      borderColor: '#CBB8C7',
                                      backgroundColor: '#FFFFFF',
                                    }
                              }
                            >
                              {task.completed && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => onToggleTask(task, selectedDateKey)}
                                className={`text-left w-full text-sm leading-snug transition-colors ${
                                  task.completed
                                    ? 'line-through text-[#94859A]'
                                    : 'text-[#2D2430]'
                                }`}
                              >
                                {task.text}
                              </button>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5E564E]">
                                {rangeText && (
                                  <>
                                    <span className="inline-flex items-center gap-1 font-mono-num">
                                      {leftTab === 'schedule' && <Clock className="w-3 h-3" />}
                                      {rangeText}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                  </>
                                )}
                                <span className={pMeta.className}>{pMeta.text}</span>
                                {recLabel && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className="inline-flex items-center gap-1 text-[10.5px] font-medium"
                                      style={{ color: accentColor }}
                                    >
                                      <Repeat className="w-2.5 h-2.5" />
                                      {recLabel}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <MoveDataPopover
                                sourceDateKey={task.dateKey}
                                itemLabel={leftTab === 'schedule' ? 'time block' : 'task'}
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
                                className="w-6 h-6 rounded-full flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] transition-colors shrink-0"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Bottom hydration log */}
                <div className="pt-2 border-t border-dashed border-[#EAD5E1] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#2D2430]">Water glasses</p>
                    <p className="text-[10px] text-[#6B5A68] font-mono-num">
                      {currentWater} of {SCHEMA_LIMITS.WATER_MAX} logged
                    </p>
                  </div>
                  <div className="flex max-w-full flex-wrap items-center justify-end gap-0.5 sm:gap-1">
                    {Array.from({ length: SCHEMA_LIMITS.WATER_MAX }, (_, idx) => {
                      const cupNum = idx + 1;
                      const filled = cupNum <= currentWater;
                      return (
                        <button
                          key={cupNum}
                          type="button"
                          onClick={() =>
                            onUpsertEntry(selectedDateKey, {
                              waterCups: cupNum === currentWater ? cupNum - 1 : cupNum,
                            })
                          }
                          aria-label={`Set water count to ${cupNum}`}
                          className="size-5 sm:size-[22px] rounded-full border flex items-center justify-center transition-[transform,background-color,color,border-color] duration-200 active:scale-90"
                          style={{
                            backgroundColor: filled ? '#EDF2FA' : '#FFFCFD',
                            borderColor: filled ? '#B7CBEB' : '#EFE1E9',
                            color: filled ? '#466AA8' : '#C9B1BE',
                          }}
                        >
                          <Droplets
                            className="w-2.5 h-2.5 transition-[fill] duration-200"
                            fill={filled ? '#466AA8' : 'none'}
                            strokeWidth={1.8}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT PAGE: Journal Title, Memory & Move controls, Quick Note, Reflection & Illustration */}
              <div
                data-book-scroll="true"
                className={`min-h-0 h-full book-page-scroll p-4 sm:p-5 ps-6 pe-6 book-page-face lg:pl-12 rounded-[14px] lg:rounded-l-none lg:rounded-r-[14px] bg-white dark:bg-[#262022] flex-col justify-between gap-4 ${
                  mobilePage === 'right' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="entry-title-input" className="sr-only">
                      Page title
                    </label>
                    <input
                      id="entry-title-input"
                      type="text"
                      value={currentTitle}
                      maxLength={SCHEMA_LIMITS.ENTRY_TITLE_MAX}
                      onChange={(e) =>
                        onUpsertEntry(selectedDateKey, { title: e.target.value }, true)
                      }
                      placeholder="Title for today..."
                      className="flex-1 min-w-[130px] font-display text-[13px] sm:text-sm font-medium text-[#2D2430] dark:text-[#F3E9DF] placeholder:text-[#AE98A8] dark:placeholder:text-[#918176] bg-transparent pb-0.5 bunny-title-input transition-colors"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      {entry && (
                        <MoveDataPopover
                          sourceDateKey={entry.dateKey}
                          itemLabel="journal page"
                          copyLabel="As memory"
                          accentColor={accentColor}
                          softColor={softColor}
                          onConfirm={(targetDate, mode) =>
                            onMoveOrCopyEntry(entry, targetDate, mode)
                          }
                        />
                      )}
                      <button
                        type="button"
                        data-active={isMemory}
                        onClick={() => onUpsertEntry(selectedDateKey, { isMemory: !isMemory })}
                        aria-label={isMemory ? 'Remove from Memories' : 'Save as Memory'}
                        className={`inline-flex items-center gap-1 px-1.5 h-[21px] text-[9.5px] font-medium whitespace-nowrap shrink-0 bunny-chip ${
                          isMemory
                            ? ''
                            : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#6A5A68] dark:text-[#D1C2B6]'
                        }`}
                        style={
                          isMemory
                            ? {
                                backgroundColor: softColor,
                                borderColor: accentColor,
                                color: '#2D2430',
                              }
                            : undefined
                        }
                      >
                        <Bookmark
                          className="w-2.5 h-2.5"
                          fill={isMemory ? accentColor : 'none'}
                          style={{ color: isMemory ? accentColor : undefined }}
                        />
                        {isMemory ? 'Memory' : 'Bookmark'}
                      </button>
                    </div>
                  </div>

                  {/* Cute tiny mood & weather bunny-ear chip selectors with pennant flags */}
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="memo-pennant-blush mr-0.5 shrink-0">Mood</span>
                      {MOOD_OPTIONS.map((m) => {
                        const active = currentMood === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            data-active={active}
                            onClick={() => onUpsertEntry(selectedDateKey, { mood: m.id })}
                            className={`px-1.5 h-[20px] text-[9.5px] font-medium whitespace-nowrap shrink-0 bunny-chip ${
                              active
                                ? m.activeBg
                                : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#6A5A68] dark:text-[#D1C2B6] hover:text-[#2D2430] dark:hover:text-[#F3E9DF]'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <span className="memo-pennant-sage mr-0.5 shrink-0">Sky</span>
                      {WEATHER_OPTIONS.map((w) => {
                        const Icon = WEATHER_ICONS[w.id];
                        const active = currentWeather === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            data-active={active}
                            onClick={() => onUpsertEntry(selectedDateKey, { weather: w.id })}
                            className={`inline-flex items-center gap-1 px-1.5 h-[20px] text-[9.5px] font-medium whitespace-nowrap shrink-0 bunny-chip ${
                              active
                                ? ''
                                : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#6A5A68] dark:text-[#D1C2B6]'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: '#EEF0E6',
                                    borderColor: '#9AA386',
                                    color: '#2F3526',
                                  }
                                : undefined
                            }
                          >
                            <Icon className="w-2.5 h-2.5" />
                            {w.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Washi-taped graph-paper Quick Note with peeking bunny */}
                  <div className="mt-6 space-y-2.5">
                    <div className="relative pt-1.5">
                      {/* Decorative gingham washi tape tab holding the memo */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-0.5 left-1/2 -translate-x-1/2 w-12 h-2.5 washi-tape-gingham -rotate-2 z-10 rounded-[1px]"
                      />
                      {/* Tiny peeking mascot clutching right edge of Quick Note */}
                      <div className={`pointer-events-none select-none absolute z-10 flex items-center justify-center ${
                        isCat
                          ? '-top-8 right-1 w-14 h-11'
                          : isBlue
                          ? '-top-7 right-1 w-16 h-9'
                          : isGreen
                          ? '-top-8 right-1 w-10 h-11'
                          : '-top-6 right-2 w-9 h-9 bunny-sticker-dark-safe rounded-full'
                      }`}>
                        <img
                          src={mascot.stickerPeeking}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-contain ${
                            isCat ? 'catty-perch-img' : isBlue || isGreen ? 'theme-doodle-img' : 'mix-blend-multiply'
                          }`}
                        />
                      </div>
                      {isCat && (
                        <CoquetteBow className="absolute -top-1 left-2 w-7 h-5 z-10 -rotate-12" />
                      )}
                      <div className="flex items-center justify-between gap-2 mb-1 pr-11">
                        <label
                          htmlFor="daily-short-note-area"
                          className="text-[11px] font-medium text-[#4A382E] dark:text-[#E7DACE]"
                        >
                          Quick Note
                        </label>
                        <span className="text-[10px] text-[#7D6B5D] dark:text-[#B9A798] font-mono-num">
                          {shortNote.length}/{SHORT_NOTE_MAX}
                        </span>
                      </div>
                      <textarea
                        ref={shortNoteRef}
                        id="daily-short-note-area"
                        data-book-scroll
                        value={shortNote}
                        maxLength={SHORT_NOTE_MAX}
                        onChange={(e) =>
                          onUpsertEntry(
                            selectedDateKey,
                            { note: composeDailyNote(e.target.value, deepNote) },
                            true
                          )
                        }
                        rows={2}
                        placeholder="Write a quick note about today..."
                        className="w-full min-h-[46px] max-h-32 overflow-y-auto overscroll-contain px-2 py-1.5 text-[10px] leading-relaxed text-[#3D2E25] dark:text-[#F3E9DF] placeholder:text-[#A49080] dark:placeholder:text-[#8E7D70] resize-none memo-grid-paper"
                      />
                    </div>

                    {/* Compact Daily Gratitude card (wired to entry.gratitude) */}
                    <div className="rounded-xl border border-dashed border-[var(--app-border)] bg-[var(--app-paper)]/85 px-2.5 py-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="daily-gratitude-input"
                          className="memo-pennant-blush inline-flex items-center gap-1 text-[9px] font-medium"
                        >
                          <Heart className="w-2.5 h-2.5" />
                          <span>Daily Gratitude</span>
                        </label>
                        <span className="text-[9.5px] font-mono-num text-[var(--app-ink-muted)]">
                          {currentGratitude.length}/{SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX}
                        </span>
                      </div>
                      <input
                        id="daily-gratitude-input"
                        type="text"
                        value={currentGratitude}
                        maxLength={SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX}
                        onChange={(e) =>
                          onUpsertEntry(selectedDateKey, { gratitude: e.target.value }, true)
                        }
                        placeholder="One small good thing from today..."
                        className="w-full h-6 px-2 text-[10px] text-[var(--app-ink)] placeholder:text-[var(--app-ink-muted)]/75 bunny-input"
                      />
                    </div>

                    <DisclosureSection title={`Reflection${deepNote ? ' · saved' : ''}`}>
                      <div className="flex items-center justify-end mb-1">
                        <span className="text-[11px] text-[var(--app-ink-muted)] font-mono-num">
                          {deepNote.length}/{DEEP_NOTE_MAX}
                        </span>
                      </div>
                      <textarea
                        ref={deepNoteRef}
                        id="daily-note-area"
                        data-book-scroll
                        value={deepNote}
                        maxLength={DEEP_NOTE_MAX}
                        onChange={(e) =>
                          onUpsertEntry(
                            selectedDateKey,
                            { note: composeDailyNote(shortNote, e.target.value) },
                            true
                          )
                        }
                        rows={5}
                        placeholder="Write your thoughts and reflections for today..."
                        className="w-full min-h-[116px] max-h-64 overflow-y-auto overscroll-contain paper-ruled px-2 py-1 text-[11.5px] leading-[26px] text-[var(--app-ink)] placeholder:text-[var(--app-ink-muted)]/75 resize-none border-t border-b border-[var(--app-border)]/50 focus:outline-none focus:border-[var(--app-accent)] transition-colors"
                      />
                    </DisclosureSection>
                  </div>
                </div>

                {/* Bunny Watercolor Sticker Spot — stitched medallion frame & heart divider */}
                <div className="pt-1 space-y-2">
                  <div aria-hidden="true" className="bunny-divider-heart">
                    {isCat ? (
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-[#1F1F1F] dark:text-[#EDEDEA] leading-none">
                        <span>✦</span>
                        <PawPrint className="w-3 h-3" />
                        <span>✦</span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#C98E89] leading-none">
                        {mascot.dividerGlyph}
                      </span>
                    )}
                  </div>
                  <div className="flex items-end justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-[11px] font-medium text-[#4A382E] dark:text-[#E7DACE]">Page illustration</p>
                      <div className="flex flex-wrap items-center gap-1">
                        {STICKER_OPTIONS.map((sticker) => {
                          const active = currentSticker === sticker.id;
                          return (
                            <button
                              key={sticker.id}
                              type="button"
                              data-active={active}
                              onClick={() =>
                                onUpsertEntry(selectedDateKey, { sticker: sticker.id })
                              }
                              className={`px-1.5 h-[20px] text-[9.5px] whitespace-nowrap shrink-0 bunny-chip ${
                                active
                                  ? ''
                                  : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#6A5A68] dark:text-[#D1C2B6]'
                              }`}
                              style={
                                active
                                  ? isCat
                                    ? {
                                        backgroundColor: '#1F1F1F',
                                        borderColor: '#1F1F1F',
                                        color: '#FFFFFF',
                                        fontWeight: 500,
                                      }
                                    : isBlue
                                    ? {
                                        backgroundColor: '#DCE8FA',
                                        borderColor: '#5E82B5',
                                        color: '#243352',
                                        fontWeight: 500,
                                      }
                                    : isGreen
                                    ? {
                                        backgroundColor: '#4E6B33',
                                        borderColor: '#3C5426',
                                        color: '#FFFFFF',
                                        fontWeight: 500,
                                      }
                                    : {
                                        backgroundColor: '#EEF0E6',
                                        borderColor: '#9AA386',
                                        color: '#2F3526',
                                        fontWeight: 500,
                                      }
                                  : undefined
                              }
                            >
                              {mascot.stickerLabels[sticker.id]}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setStickerDrawerOpen(true)}
                          className="inline-flex items-center gap-1 px-2 h-[20px] text-[9.5px] font-medium text-[#4A382E] dark:text-[#F0E3D6] bg-[#FBF4EA] dark:bg-[#3A302B] border-[#DFCBB3] dark:border-[#5C4C42] hover:bg-[#F5EADC] dark:hover:bg-[#463A34] whitespace-nowrap shrink-0 bunny-chip"
                        >
                          <Stamp className="w-2.5 h-2.5 shrink-0" style={{ color: isCat ? undefined : '#A56C68' }} />
                          <span>Stickers</span>
                        </button>
                      </div>
                    </div>

                    {stickerMeta.src ? (
                      <div
                        data-liquid="true"
                        className="relative w-15 h-15 shrink-0 bunny-medallion-frame flex items-center justify-center p-1.5"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-7 h-2 washi-tape-sage rounded-[1px] rotate-2"
                        />
                        <img
                          src={stickerMeta.src}
                          alt={`${stickerMeta.label} ${isCat ? 'cat' : 'bunny'} illustration`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mix-blend-multiply select-none pointer-events-none rounded-full"
                        />
                      </div>
                    ) : (
                      <div className="w-15 h-15 shrink-0 bunny-medallion-frame flex items-center justify-center px-1.5 text-center">
                        <span className="text-[9.5px] text-[#8E7B6C] leading-tight">No art</span>
                      </div>
                    )}
                  </div>

                  {/* Compact interactive sticker hint chip */}
                  {entry?.placedStickers && entry.placedStickers.length > 0 && (
                    <div className="pt-1.5 border-t border-dashed border-[var(--app-border)] flex items-center justify-between gap-2 text-[9.5px] text-[var(--app-ink-muted)]">
                      <span className="font-mono-num">
                        {entry.placedStickers.length} sticker{entry.placedStickers.length === 1 ? '' : 's'} — drag, resize, or rotate on page
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpsertEntry(selectedDateKey, { placedStickers: [] })}
                        className="text-[9.5px] hover:underline shrink-0"
                        style={{ color: accentColor }}
                      >
                        Clear all
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </Interactive3DBook>

      <StickerTrayDrawer
        open={stickerDrawerOpen}
        onClose={() => setStickerDrawerOpen(false)}
        onPlaceSticker={(item) => {
          paperAudio.playStickerPop();
          const currentList = entry?.placedStickers || [];
          if (currentList.length >= SCHEMA_LIMITS.PLACED_STICKERS_MAX) return;
          const presetOffsets = [
            { x: 82, y: 24, rotate: -6 },
            { x: 84, y: 74, rotate: 5 },
            { x: 16, y: 78, rotate: -4 },
            { x: 46, y: 22, rotate: 3 },
          ];
          const p = presetOffsets[currentList.length % presetOffsets.length];
          onUpsertEntry(selectedDateKey, {
            placedStickers: [
              ...currentList,
              {
                id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                src: item.src,
                title: item.title,
                x: p.x,
                y: p.y,
                scale: 1,
                rotate: p.rotate,
              },
            ],
          });
        }}
        accentColor={accentColor}
        softColor={softColor}
      />
    </section>
  );
}
