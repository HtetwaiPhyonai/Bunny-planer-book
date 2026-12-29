import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Search, Trash2 } from 'lucide-react';
import {
  ART_ASSETS,
  MOOD_OPTIONS,
  MoodType,
  PlannerEntry,
  PlannerTask,
  STICKER_OPTIONS,
} from '../types/planner';
import { formatMediumDate, formatShortDate, relativeDayLabel } from '../lib/dates';
import { formatNotePreview } from '../lib/noteFormat';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';
import { BLUE_ART_ASSETS, CAT_ART_ASSETS, GREEN_ART_ASSETS } from '../types/planner';
import { useAppearance } from '../lib/appearance';
import { PawPrint } from './CoquetteBow';

interface RecentPagesViewProps {
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  recentDateKeys: string[];
  accentColor: string;
  softColor: string;
  onOpenDate: (dateKey: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onMoveOrCopyEntry: (entry: PlannerEntry, targetDateKey: string, mode: MoveActionMode) => void;
  onAddStarterPages: () => void;
}

export function RecentPagesView({
  entries,
  tasks,
  recentDateKeys,
  accentColor,
  softColor,
  onOpenDate,
  onDeleteEntry,
  onMoveOrCopyEntry,
  onAddStarterPages,
}: RecentPagesViewProps) {
  const { isCat, isBlue, isGreen, mascot } = useAppearance();
  const [searchText, setSearchText] = useState('');
  const [moodFilter, setMoodFilter] = useState<'all' | MoodType>('all');
  const [memoriesOnly, setMemoriesOnly] = useState(false);

  const taskCountByDate = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    tasks.forEach((t) => {
      if (t.kind === 'schedule') return;
      const curr = map.get(t.dateKey) || { total: 0, done: 0 };
      curr.total += 1;
      if (t.completed) curr.done += 1;
      map.set(t.dateKey, curr);
    });
    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return entries.filter((entry) => {
      if (memoriesOnly && !entry.isMemory) return false;
      if (moodFilter !== 'all' && entry.mood !== moodFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.note.toLowerCase().includes(q) ||
        entry.gratitude.toLowerCase().includes(q) ||
        entry.dateKey.includes(q)
      );
    });
  }, [entries, searchText, moodFilter, memoriesOnly]);

  return (
    <section aria-label="Recent history and memories" className="w-full animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-medium text-[#2D2430] tracking-tight">
            Memories &amp; recent pages
          </h1>
          <p className="text-xs sm:text-sm text-[#5E564E] mt-1">
            Flip back through your recently opened dates and bookmarked journal memories.
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3 h-3 text-[#8A7B90] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search pages or memories..."
            className="bunny-input w-full h-7 pl-7 text-[11px] text-[#2D2430] placeholder:text-[#96889B]"
          />
        </div>
      </div>

      {/* Recently visited history strip */}
      {recentDateKeys.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] text-[#5E564E] mr-1">Recently visited</span>
          {recentDateKeys.slice(0, 8).map((dk) => (
            <button
              key={dk}
              type="button"
              onClick={() => onOpenDate(dk)}
              className="bunny-chip px-2 h-6 bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[10.5px] font-mono-num text-[#2D2430] dark:text-[#F3E9DF] hover:bg-[#FCF6F9] dark:hover:bg-[#3A3132] whitespace-nowrap"
            >
              {formatShortDate(dk)}
            </button>
          ))}
        </div>
      )}

      {/* Interactive filter controls */}
      <div className="flex flex-wrap items-center gap-1.5 mb-5 pt-1">
        <button
          type="button"
          data-active={memoriesOnly}
          onClick={() => setMemoriesOnly((v) => !v)}
          className={`bunny-chip inline-flex items-center gap-1 px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
            memoriesOnly
              ? ''
              : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#2D2430] dark:text-[#E7DACE]'
          }`}
          style={
            memoriesOnly
              ? { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
              : undefined
          }
        >
          <Bookmark className="w-3 h-3" fill={memoriesOnly ? '#FFFFFF' : 'none'} />
          Bookmarked memories
        </button>

        <button
          type="button"
          data-active={moodFilter === 'all'}
          onClick={() => setMoodFilter('all')}
          className={`bunny-chip px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
            moodFilter === 'all'
              ? ''
              : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#5E564E] dark:text-[#D1C2B6]'
          }`}
          style={
            moodFilter === 'all'
              ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
              : undefined
          }
        >
          All moods
        </button>
        {MOOD_OPTIONS.map((m) => {
          const active = moodFilter === m.id;
          return (
            <button
              key={m.id}
              type="button"
              data-active={active}
              onClick={() => setMoodFilter(m.id)}
              className={`bunny-chip px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
                active
                  ? ''
                  : 'bg-white dark:bg-[#2F2829] border-[#EBD6E2] dark:border-[#4A3F38] text-[#5E564E] dark:text-[#D1C2B6]'
              }`}
              style={
                active
                  ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                  : undefined
              }
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="memo-stitched-cream p-8 text-center flex flex-col items-center gap-2">
          <div className="w-24 h-24 bunny-medallion-frame flex items-center justify-center p-1">
            <img
              src={mascot.stickerMedallion}
              alt={isCat ? 'Sitting black cat medallion' : 'Grey bunny holding a blush tulip inside a sage wreath'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain mix-blend-multiply rounded-full"
            />
          </div>
          <h2 className="font-display text-base sm:text-lg font-medium text-[#3D2E25] dark:text-[#F3E9DF] mt-1">
            {entries.length === 0 ? 'Your planner book is fresh' : 'No matching pages'}
          </h2>
          <p className="text-xs sm:text-sm text-[#7A6356] dark:text-[#C5B4A5] max-w-md mx-auto">
            {entries.length === 0
              ? mascot.emptyHint
              : 'Try clearing your search or turning off the Memories filter.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {entries.length === 0 && (
              <button
                type="button"
                onClick={onAddStarterPages}
                className="bunny-btn px-3.5 h-7 text-[11px] font-medium text-white"
                style={{ backgroundColor: accentColor }}
              >
                Add starter pages
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setMoodFilter('all');
                setMemoriesOnly(false);
              }}
              className="bunny-chip px-3 h-7 text-[11px] font-medium text-[#2D2430] bg-[#FCF6F9] border-[#E6CEDB] hover:bg-[#F5EEF3]"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
          {filtered.map((entry, idx) => {
            const sticker = STICKER_OPTIONS.find((s) => s.id === entry.sticker);
            const moodLabel = MOOD_OPTIONS.find((m) => m.id === entry.mood)?.label ?? 'Cozy';
            const counts = taskCountByDate.get(entry.dateKey) || { total: 0, done: 0 };
            const tapeClasses = [
              'washi-tape-gingham -rotate-2',
              'washi-tape-sage rotate-1',
              'washi-tape-blush -rotate-1',
              'washi-tape-sage-plaid rotate-2',
            ];

            const catTopPoses = [
              CAT_ART_ASSETS.cattyHeadSleepy,
              CAT_ART_ASSETS.cattyNapTop,
              CAT_ART_ASSETS.cattyWedPeek,
              CAT_ART_ASSETS.cattyButtTail,
              CAT_ART_ASSETS.cattyTinyEyes,
              CAT_ART_ASSETS.cattyStretch,
            ];

            const blueTopPoses = [
              BLUE_ART_ASSETS.pupNap,
              BLUE_ART_ASSETS.pupWrite,
              BLUE_ART_ASSETS.stars,
              BLUE_ART_ASSETS.pupSitSmile,
              BLUE_ART_ASSETS.birdHat,
            ];
            const greenTopPoses = [
              GREEN_ART_ASSETS.bunnyRead,
              GREEN_ART_ASSETS.orangeHouse,
              GREEN_ART_ASSETS.bunnyHoldFlower,
              GREEN_ART_ASSETS.flowerTrio,
              GREEN_ART_ASSETS.bunnySitOrange,
            ];

            return (
              <article
                key={entry.id}
                data-liquid="true"
                className={`relative group rounded-2xl p-5 pt-6 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5 ${
                  isCat
                    ? 'catty-card-border'
                    : isBlue
                    ? 'blue-card-frame'
                    : isGreen
                    ? 'green-card-frame'
                    : 'bg-[#FFFCF6] dark:bg-[#272122] border border-dashed border-[#DBC8B2] dark:border-[#4D423A]'
                }`}
              >
                {isCat ? (
                  <>
                    <img
                      src={catTopPoses[idx % catTopPoses.length]}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className={`absolute w-12 h-9 z-10 catty-perch-img ${
                        idx % 2 === 0 ? '-top-5 left-4' : '-top-5 right-4'
                      }`}
                    />
                    <PawPrint className="absolute bottom-3 right-3.5 w-3.5 h-3.5 text-[#1F1F1F]/18 dark:text-white/20" />
                  </>
                ) : isBlue ? (
                  <img
                    src={blueTopPoses[idx % blueTopPoses.length]}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className={`absolute w-11 h-9 z-10 theme-doodle-img ${
                      idx % 2 === 0 ? '-top-5 left-4' : '-top-5 right-4'
                    }`}
                  />
                ) : isGreen ? (
                  <img
                    src={greenTopPoses[idx % greenTopPoses.length]}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className={`absolute w-10 h-10 z-10 theme-doodle-img ${
                      idx % 2 === 0 ? '-top-6 left-4' : '-top-6 right-4'
                    }`}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-12 h-2.5 rounded-[1px] ${
                      tapeClasses[idx % tapeClasses.length]
                    }`}
                  />
                )}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E564E] dark:text-[#C5B4A5] mb-1">
                        <span>{relativeDayLabel(entry.dateKey)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{moodLabel}</span>
                        {entry.isMemory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: accentColor }}>Memory</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-medium text-[#2D2430] dark:text-[#F3E9DF] leading-snug line-clamp-2">
                        {entry.title || 'Untitled spread'}
                      </h2>
                    </div>

                    {sticker?.src && (
                      <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-white bunny-sticker-dark-safe">
                        <img
                          src={mascot.getStickerSrc(sticker.id) || sticker.src}
                          alt={`${mascot.stickerLabels[sticker.id]} ${isCat ? 'cat' : 'bunny'} illustration`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mix-blend-multiply pointer-events-none"
                        />
                      </div>
                    )}
                  </div>

                  <p className="mt-3 text-sm text-[#584B5D] dark:text-[#D5C7BC] leading-relaxed line-clamp-3">
                    {formatNotePreview(entry.note) || 'No journal note written for this day yet.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F0E8EE] dark:border-[#3E3536] flex items-center justify-between gap-2">
                  <div className="text-xs text-[#5E564E] dark:text-[#C5B4A5] font-mono-num">
                    {formatMediumDate(entry.dateKey)} · {counts.done}/{counts.total} tasks
                  </div>

                  <div className="flex items-center gap-1">
                    <MoveDataPopover
                      sourceDateKey={entry.dateKey}
                      itemLabel="journal page"
                      copyLabel="As memory"
                      accentColor={accentColor}
                      softColor={softColor}
                      compact
                      onConfirm={(targetDate, mode) =>
                        onMoveOrCopyEntry(entry, targetDate, mode)
                      }
                    />
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete page "${entry.title}"`}
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDate(entry.dateKey)}
                      className="bunny-chip inline-flex items-center gap-1 px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap"
                      style={{ backgroundColor: softColor, borderColor: '#E8CDD9', color: '#2D2430' }}
                    >
                      Open
                      <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
