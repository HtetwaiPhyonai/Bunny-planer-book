import { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check } from 'lucide-react';
import {
  MOOD_OPTIONS,
  PlannerEntry,
  PlannerTask,
  STICKER_OPTIONS,
  WEATHER_OPTIONS,
} from '../types/planner';
import { formatShortDate, relativeDayLabel, shiftDateKey, todayKey } from '../lib/dates';
import {
  PAGE_TEMPLATES,
  PageTemplate,
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY_LABELS,
  TemplateCategory,
} from '../lib/pageTemplates';

interface TemplatesViewProps {
  selectedDateKey: string;
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  accentColor: string;
  softColor: string;
  onApplyTemplate: (dateKey: string, template: PageTemplate) => Promise<void>;
  onOpenDate: (dateKey: string) => void;
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function TemplatesView({
  selectedDateKey,
  entries,
  tasks,
  accentColor,
  softColor,
  onApplyTemplate,
  onOpenDate,
}: TemplatesViewProps) {
  const today = todayKey();
  const tomorrow = shiftDateKey(today, 1);

  const [targetDateKey, setTargetDateKey] = useState(selectedDateKey);
  const [category, setCategory] = useState<'all' | TemplateCategory>('all');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [applied, setApplied] = useState<{ templateId: string; dateKey: string; name: string } | null>(
    null
  );

  const datePresets = useMemo(() => {
    const presets = [
      { key: today, label: 'Today' },
      { key: tomorrow, label: 'Tomorrow' },
    ];
    if (selectedDateKey !== today && selectedDateKey !== tomorrow) {
      presets.push({ key: selectedDateKey, label: 'Open page' });
    }
    return presets;
  }, [today, tomorrow, selectedDateKey]);

  const visibleTemplates = useMemo(
    () =>
      category === 'all'
        ? PAGE_TEMPLATES
        : PAGE_TEMPLATES.filter((template) => template.category === category),
    [category]
  );

  const targetEntry = entries.find((entry) => entry.dateKey === targetDateKey);
  const targetTaskCount = tasks.filter((task) => task.dateKey === targetDateKey).length;
  const targetHasContent = Boolean(targetEntry) || targetTaskCount > 0;
  const appliedTemplate = applied ? PAGE_TEMPLATES.find((t) => t.id === applied.templateId) : undefined;
  const bannerVisible =
    applied !== null && applied.dateKey === targetDateKey && appliedTemplate !== undefined;

  const handleApply = async (template: PageTemplate) => {
    if (applyingId) return;
    setApplyingId(template.id);
    try {
      await onApplyTemplate(targetDateKey, template);
      setApplied({ templateId: template.id, dateKey: targetDateKey, name: template.name });
    } finally {
      setApplyingId(null);
    }
  };

  const setDateFromInput = (value: string) => {
    if (DATE_KEY_PATTERN.test(value)) {
      setTargetDateKey(value);
    }
  };

  return (
    <section aria-label="Planner page templates" className="w-full animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-medium text-[var(--app-ink)] tracking-tight">
            Page templates
          </h1>
          <p className="text-xs sm:text-sm text-[var(--app-ink-muted)] mt-1 max-w-2xl">
            Start a beautiful day page in one tap — each template sets the mood, weather, page
            illustration, starter note and a few gentle tasks.
          </p>
        </div>
      </div>

      {/* Date dock */}
      <div className="rounded-2xl border border-[var(--app-border)] bg-white/70 dark:bg-[#2F2829]/60 p-3 mb-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--app-ink)]">
            <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.8} />
            Apply to
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {datePresets.map((preset) => {
              const active = targetDateKey === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  data-active={active}
                  aria-pressed={active}
                  onClick={() => setTargetDateKey(preset.key)}
                  className={`bunny-chip px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap ${
                    active
                      ? ''
                      : 'bg-white dark:bg-[#2F2829] border-[var(--app-border)] text-[var(--app-ink-muted)]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
                      : undefined
                  }
                >
                  {preset.label}
                </button>
              );
            })}
            <input
              type="date"
              aria-label="Pick a date for the template"
              value={targetDateKey}
              onChange={(e) => setDateFromInput(e.target.value)}
              className="h-6 px-2 rounded-md border border-[var(--app-border)] bg-white dark:bg-[#2F2829] text-[10.5px] text-[var(--app-ink)] focus:outline-none focus:border-[var(--app-accent)]"
            />
          </div>
          <span className="ml-auto text-[11px] text-[var(--app-ink-muted)]">
            <span className="font-medium text-[var(--app-ink)]">{relativeDayLabel(targetDateKey)}</span>
            {' · '}
            <span className="font-mono-num">{targetDateKey}</span>
          </span>
        </div>
        <p className="mt-2 text-[10.5px] text-[var(--app-ink-muted)]">
          {targetHasContent
            ? 'This date already has a page. Mood, weather and illustration are refreshed; your notes, gratitude and existing tasks are kept.'
            : 'A fresh page will be created with the template’s note, gratitude and tasks.'}
        </p>
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap items-center gap-1.5 mb-4">
        <button
          type="button"
          data-active={category === 'all'}
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
          className={`bunny-chip px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
            category === 'all'
              ? ''
              : 'bg-white dark:bg-[#2F2829] border-[var(--app-border)] text-[var(--app-ink-muted)]'
          }`}
          style={
            category === 'all'
              ? { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
              : undefined
          }
        >
          All
        </button>
        {TEMPLATE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              data-active={active}
              aria-pressed={active}
              onClick={() => setCategory(cat)}
              className={`bunny-chip px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
                active
                  ? ''
                  : 'bg-white dark:bg-[#2F2829] border-[var(--app-border)] text-[var(--app-ink-muted)]'
              }`}
              style={
                active
                  ? { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
                  : undefined
              }
            >
              {TEMPLATE_CATEGORY_LABELS[cat]}
            </button>
          );
        })}
        <span className="ml-auto text-[10.5px] text-[var(--app-ink-muted)] font-mono-num">
          {visibleTemplates.length} template{visibleTemplates.length === 1 ? '' : 's'}
        </span>
      </div>

      {bannerVisible && applied && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-3.5 py-2.5 border"
          style={{ backgroundColor: softColor, borderColor: `${accentColor}45` }}
        >
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#2D2430]">
            <Check className="size-3.5 shrink-0" strokeWidth={2.4} />
            Added “{applied.name}” to {relativeDayLabel(applied.dateKey)} ({formatShortDate(applied.dateKey)})
          </span>
          <button
            type="button"
            onClick={() => onOpenDate(applied.dateKey)}
            className="ml-auto inline-flex items-center gap-1 px-2.5 h-6 rounded-lg text-[10.5px] font-medium text-white whitespace-nowrap active:scale-[0.97] transition-transform"
            style={{ backgroundColor: accentColor }}
          >
            Open page
            <ArrowUpRight className="size-3" strokeWidth={2.2} />
          </button>
        </div>
      )}

      {/* Template cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleTemplates.map((template) => {
          const sticker = STICKER_OPTIONS.find((option) => option.id === template.sticker);
          const moodLabel = MOOD_OPTIONS.find((option) => option.id === template.mood)?.label ?? '';
          const weatherLabel =
            WEATHER_OPTIONS.find((option) => option.id === template.weather)?.label ?? '';
          const isApplied =
            applied?.templateId === template.id && applied.dateKey === targetDateKey;
          const isBusy = applyingId === template.id;
          const accentTaskCount = template.tasks.filter((t) => t.priority === 'important').length;

          return (
            <article
              key={template.id}
              className="memo-stitched-cream relative flex flex-col overflow-hidden pt-4"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -top-1 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-3 rounded-[2px] ${template.tapeClass}`}
              />

              {/* Mini planner page preview */}
              <div className="mx-3 mb-3 rounded-[10px] border border-[#E7DAC8] bg-[#FFFDF8] px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-[13px] font-medium leading-tight text-[#3D2E25] truncate">
                      {template.title}
                    </p>
                    <p className="mt-0.5 text-[9.5px] text-[#8A7563]">
                      {moodLabel} · {weatherLabel}
                    </p>
                  </div>
                  {sticker?.src ? (
                    <img
                      src={sticker.src}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 -mt-1 shrink-0 rounded-lg object-cover mix-blend-multiply"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="h-11 w-11 -mt-1 shrink-0 rounded-lg border border-dashed border-[#DCC9B4]"
                      style={{
                        backgroundImage:
                          'radial-gradient(rgba(176, 150, 124, 0.55) 1px, transparent 1.1px)',
                        backgroundSize: '6px 6px',
                      }}
                    />
                  )}
                </div>

                <p className="mt-2 line-clamp-2 text-[10px] leading-[1.55] text-[#6B5A4A]">
                  {template.note.replace(/\n+/g, ' · ')}
                </p>

                <ul className="mt-2 space-y-1 border-t border-dashed border-[#E8DCCD] pt-2">
                  {template.tasks.slice(0, 3).map((task) => (
                    <li
                      key={task.text}
                      className="flex items-center gap-1.5 text-[10px] text-[#4A3B30]"
                    >
                      <span
                        aria-hidden="true"
                        className={`size-2.5 shrink-0 rounded-[3px] border ${
                          task.priority === 'important'
                            ? 'border-[#C48A85] bg-[#F6E8E5]'
                            : 'border-[#D9C7B4] bg-white'
                        }`}
                      />
                      <span className="truncate">{task.text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-auto px-3.5 pb-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-sm font-medium text-[#2D2430] truncate">
                    {template.name}
                  </h2>
                  <span className="shrink-0 text-[9.5px] font-mono-num uppercase tracking-wider text-[#96889B]">
                    {TEMPLATE_CATEGORY_LABELS[template.category]}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#5E564E] min-h-[36px]">
                  {template.tagline}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#8A7563]">
                  <span className="font-mono-num">
                    {template.tasks.length} task{template.tasks.length === 1 ? '' : 's'}
                  </span>
                  {accentTaskCount > 0 && (
                    <span>{accentTaskCount} important</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleApply(template)}
                  disabled={isBusy}
                  aria-label={`Apply ${template.name} template to ${relativeDayLabel(targetDateKey)}`}
                  className="bunny-btn mt-2.5 w-full h-8 rounded-[9px] border inline-flex items-center justify-center gap-1.5 text-[11px] font-medium whitespace-nowrap disabled:opacity-60 disabled:cursor-wait"
                  style={
                    isApplied
                      ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                      : { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
                  }
                >
                  {isApplied ? (
                    <>
                      <Check className="size-3.5" strokeWidth={2.4} />
                      Added to {formatShortDate(targetDateKey)}
                    </>
                  ) : (
                    <>
                      <CalendarDays className="size-3.5" strokeWidth={2} />
                      {isBusy ? 'Applying…' : `Apply to ${formatShortDate(targetDateKey)}`}
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {visibleTemplates.length === 0 && (
        <div className="memo-stitched-cream p-8 text-center">
          <p className="text-xs text-[#5E564E]">No templates in this category yet.</p>
        </div>
      )}
    </section>
  );
}
