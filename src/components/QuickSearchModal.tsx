import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Circle,
  Search,
  Target,
  X,
} from 'lucide-react';
import {
  MOOD_OPTIONS,
  PlannerEntry,
  PlannerGoal,
  PlannerTask,
} from '../types/planner';
import { formatMediumDate, relativeDayLabel } from '../lib/dates';
import { formatNotePreview } from '../lib/noteFormat';
import { useAppearance } from '../lib/appearance';

interface QuickSearchModalProps {
  open: boolean;
  initialTab?: 'search' | 'bookmarks';
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  goals: PlannerGoal[];
  accentColor: string;
  softColor: string;
  onClose: () => void;
  onOpenDate: (dateKey: string) => void;
  onOpenGoals: () => void;
}

export function QuickSearchModal({
  open,
  initialTab = 'search',
  entries,
  tasks,
  goals,
  accentColor,
  softColor,
  onClose,
  onOpenDate,
  onOpenGoals,
}: QuickSearchModalProps) {
  const { mascot } = useAppearance();
  const [tab, setTab] = useState<'search' | 'bookmarks'>(initialTab);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const bookmarkedEntries = useMemo(
    () =>
      [...entries]
        .filter((e) => e.isMemory)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [entries]
  );

  const matchedEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    if (!q) return sorted.slice(0, 8);
    return sorted
      .filter((e) => {
        const preview = formatNotePreview(e.note);
        return (
          e.title.toLowerCase().includes(q) ||
          preview.toLowerCase().includes(q) ||
          e.gratitude.toLowerCase().includes(q) ||
          e.mood.toLowerCase().includes(q) ||
          e.dateKey.includes(q) ||
          formatMediumDate(e.dateKey).toLowerCase().includes(q)
        );
      })
      .slice(0, 14);
  }, [entries, q]);

  const matchedTasks = useMemo(() => {
    if (!q) return [];
    return tasks
      .filter((t) => t.text.toLowerCase().includes(q) || t.dateKey.includes(q))
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, 10);
  }, [tasks, q]);

  const matchedGoals = useMemo(() => {
    if (!q) return [];
    return goals
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.notes.toLowerCase().includes(q) ||
          g.periodKey.includes(q)
      )
      .slice(0, 6);
  }, [goals, q]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick search and bookmark ribbons"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#141114]/45 backdrop-blur-[3px] p-4 flex items-start justify-center pt-[10vh] animate-page-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] memo-stitched-cream overflow-hidden flex flex-col max-h-[76vh] shadow-[0_28px_72px_-24px_rgba(16,12,18,0.5)]"
      >
        {/* Top search & close header */}
        <div className="px-4 pt-4 pb-3 border-b border-dashed border-[var(--app-border)] flex items-center gap-2">
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (tab !== 'search') setTab('search');
            }}
            placeholder="Search pages, gratitude, tasks, goals..."
            className="flex-1 min-w-0 bg-transparent text-xs text-[var(--app-ink)] placeholder:text-[var(--app-ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="size-6 rounded-full flex items-center justify-center text-[var(--app-ink-muted)] hover:bg-black/8 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Mode switch tabs */}
        <div className="px-4 py-2 border-b border-dashed border-[var(--app-border)] flex items-center gap-1.5">
          <button
            type="button"
            data-active={tab === 'search'}
            onClick={() => setTab('search')}
            className="bunny-chip inline-flex items-center gap-1 px-2.5 h-6 text-[10px] font-medium"
            style={
              tab === 'search'
                ? { backgroundColor: softColor, borderColor: accentColor, color: 'var(--app-ink)' }
                : { color: 'var(--app-ink-muted)' }
            }
          >
            <Search className="w-2.5 h-2.5" />
            <span>Quick Search</span>
          </button>
          <button
            type="button"
            data-active={tab === 'bookmarks'}
            onClick={() => setTab('bookmarks')}
            className="bunny-chip inline-flex items-center gap-1 px-2.5 h-6 text-[10px] font-medium"
            style={
              tab === 'bookmarks'
                ? { backgroundColor: softColor, borderColor: accentColor, color: 'var(--app-ink)' }
                : { color: 'var(--app-ink-muted)' }
            }
          >
            <Bookmark className="w-2.5 h-2.5" fill={tab === 'bookmarks' ? 'currentColor' : 'none'} />
            <span>Bookmarks ({bookmarkedEntries.length})</span>
          </button>
          <span className="ml-auto text-[9.5px] font-mono-num text-[var(--app-ink-muted)] hidden sm:inline">
            Esc to close
          </span>
        </div>

        {/* Results scroll area */}
        <div className="p-3.5 overflow-y-auto space-y-3 text-left">
          {tab === 'bookmarks' ? (
            bookmarkedEntries.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <img
                  src={mascot.stickerPeeking}
                  alt=""
                  aria-hidden="true"
                  className="w-12 h-12 mx-auto object-contain theme-doodle-img"
                />
                <p className="text-xs font-medium text-[var(--app-ink)]">No bookmark ribbons yet</p>
                <p className="text-[11px] text-[var(--app-ink-muted)]">
                  Tap Bookmark on any daily spread to pin it here.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {bookmarkedEntries.map((entry) => {
                  const mood = MOOD_OPTIONS.find((m) => m.id === entry.mood);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        onOpenDate(entry.dateKey);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl border border-dashed border-[var(--app-border)] hover:border-[var(--app-accent)] hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors flex items-center gap-2.5"
                    >
                      <Bookmark
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: accentColor }}
                        fill={accentColor}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[var(--app-ink)] truncate">
                          {entry.title || formatMediumDate(entry.dateKey)}
                        </p>
                        <p className="text-[10.5px] text-[var(--app-ink-muted)] truncate">
                          {relativeDayLabel(entry.dateKey)}
                          {mood ? ` · ${mood.label}` : ''}
                          {entry.gratitude ? ` · “${entry.gratitude}”` : ''}
                        </p>
                      </div>
                      <ArrowRight className="w-3 h-3 shrink-0 text-[var(--app-ink-muted)]" />
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <>
              <div>
                <p className="text-[10px] font-mono-num uppercase tracking-wider text-[var(--app-ink-muted)] px-1 mb-1.5">
                  {q ? `Pages (${matchedEntries.length})` : 'Recent Pages'}
                </p>
                {matchedEntries.length === 0 ? (
                  <p className="text-[11px] text-[var(--app-ink-muted)] px-2 py-2">
                    No matching journal pages.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {matchedEntries.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          onOpenDate(entry.dateKey);
                          onClose();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl border border-transparent hover:border-dashed hover:border-[var(--app-border)] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors flex items-center gap-2.5"
                      >
                        <Bookmark
                          className="w-3 h-3 shrink-0"
                          style={{ color: entry.isMemory ? accentColor : 'var(--app-ink-muted)' }}
                          fill={entry.isMemory ? accentColor : 'none'}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[var(--app-ink)] truncate">
                            {entry.title || 'Untitled page'}
                          </p>
                          <p className="text-[10px] text-[var(--app-ink-muted)] truncate">
                            {formatMediumDate(entry.dateKey)}
                            {entry.gratitude
                              ? ` · Gratitude: ${entry.gratitude}`
                              : formatNotePreview(entry.note)
                              ? ` · ${formatNotePreview(entry.note)}`
                              : ''}
                          </p>
                        </div>
                        <ArrowRight className="w-3 h-3 shrink-0 text-[var(--app-ink-muted)]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {q && matchedTasks.length > 0 && (
                <div className="pt-2 border-t border-dashed border-[var(--app-border)]">
                  <p className="text-[10px] font-mono-num uppercase tracking-wider text-[var(--app-ink-muted)] px-1 mb-1.5">
                    Tasks ({matchedTasks.length})
                  </p>
                  <div className="space-y-1">
                    {matchedTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => {
                          onOpenDate(task.dateKey);
                          onClose();
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center gap-2"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                        ) : (
                          <Circle className="w-3 h-3 shrink-0 text-[var(--app-ink-muted)]" />
                        )}
                        <span
                          className={`text-xs truncate flex-1 ${
                            task.completed
                              ? 'line-through text-[var(--app-ink-muted)]'
                              : 'text-[var(--app-ink)]'
                          }`}
                        >
                          {task.text}
                        </span>
                        <span className="text-[9.5px] font-mono-num text-[var(--app-ink-muted)] shrink-0">
                          {task.dateKey}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {q && matchedGoals.length > 0 && (
                <div className="pt-2 border-t border-dashed border-[var(--app-border)]">
                  <p className="text-[10px] font-mono-num uppercase tracking-wider text-[var(--app-ink-muted)] px-1 mb-1.5">
                    Goals ({matchedGoals.length})
                  </p>
                  <div className="space-y-1">
                    {matchedGoals.map((goal) => (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => {
                          onOpenGoals();
                          onClose();
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center gap-2"
                      >
                        <Target className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                        <span className="text-xs text-[var(--app-ink)] truncate flex-1">
                          {goal.title}
                        </span>
                        <span className="text-[9.5px] font-mono-num text-[var(--app-ink-muted)] shrink-0">
                          {goal.progress}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
