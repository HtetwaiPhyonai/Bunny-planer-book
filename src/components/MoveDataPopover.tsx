import { useEffect, useRef, useState } from 'react';
import { ArrowRightLeft, Calendar, Copy, X } from 'lucide-react';
import { formatShortDate, getNextMondayKey, shiftDateKey } from '../lib/dates';

export type MoveActionMode = 'move' | 'copy';

interface MoveDataPopoverProps {
  sourceDateKey: string;
  itemLabel: string;
  copyLabel?: string;
  accentColor: string;
  softColor: string;
  compact?: boolean;
  align?: 'left' | 'right';
  onConfirm: (targetDateKey: string, mode: MoveActionMode) => void;
}

export function MoveDataPopover({
  sourceDateKey,
  itemLabel,
  copyLabel = 'Copy as memory',
  accentColor,
  softColor,
  compact = false,
  align = 'right',
  onConfirm,
}: MoveDataPopoverProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<MoveActionMode>('move');
  const tomorrowKey = shiftDateKey(sourceDateKey, 1);
  const nextMondayKey = getNextMondayKey(sourceDateKey);
  const [targetDate, setTargetDate] = useState<string>(tomorrowKey);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setTargetDate(shiftDateKey(sourceDateKey, 1));
    setMode('move');

    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, sourceDateKey]);

  const applyAction = (chosenDate: string, chosenMode = mode) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(chosenDate)) return;
    if (chosenMode === 'move' && chosenDate === sourceDateKey) {
      setOpen(false);
      return;
    }
    onConfirm(chosenDate, chosenMode);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label={`Move or copy ${itemLabel}`}
        title="Move to..."
        className={
          compact
            ? 'w-5 h-5 rounded-full flex items-center justify-center text-[#8A7B90] hover:text-[#2D2430] hover:bg-[#F7EEF3] transition-colors shrink-0'
            : 'bunny-chip inline-flex items-center gap-1 px-1.5 h-[21px] border-[#EBD6E2] bg-white text-[9.5px] font-medium text-[#5A4B60] hover:text-[#2D2430] hover:bg-[#FCF6F9] whitespace-nowrap shrink-0'
        }
      >
        <ArrowRightLeft className="w-2.5 h-2.5" />
        {!compact && <span>Move</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Move or copy ${itemLabel}`}
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-full mt-2 z-50 w-64 rounded-2xl bg-white border border-dashed border-[#E2C8D7] p-3 shadow-lg shadow-[#3E2434]/12 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <p className="text-[11px] font-semibold text-[#2D2430] truncate">
              {itemLabel}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close move dialog"
              className="w-5 h-5 rounded-full flex items-center justify-center text-[#8A7B90] hover:text-[#2D2430] hover:bg-[#F7EEF3]"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Move vs Copy mode toggle */}
          <div className="bunny-segment grid grid-cols-2 gap-1 mb-2.5">
            <button
              type="button"
              onClick={() => setMode('move')}
              className={`inline-flex items-center justify-center gap-1 py-1 px-2 rounded-md text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                mode === 'move' ? 'bg-white text-[#2D2430] shadow-xs' : 'text-[#5E564E]'
              }`}
            >
              <ArrowRightLeft className="w-2.5 h-2.5" />
              Move
            </button>
            <button
              type="button"
              onClick={() => setMode('copy')}
              className={`inline-flex items-center justify-center gap-1 py-1 px-2 rounded-md text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                mode === 'copy' ? 'bg-white text-[#2D2430] shadow-xs' : 'text-[#5E564E]'
              }`}
            >
              <Copy className="w-2.5 h-2.5" />
              {copyLabel}
            </button>
          </div>

          {/* Quick target buttons */}
          <p className="text-[10.5px] text-[#5E564E] mb-1">Quick targets</p>
          <div className="grid grid-cols-2 gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={() => applyAction(tomorrowKey)}
              className="px-2 py-1.5 rounded-lg border border-dashed border-[#E6CEDB] text-left hover:bg-[#FCF6F9] transition-colors"
              style={{ backgroundColor: targetDate === tomorrowKey ? softColor : '#FFFFFF' }}
            >
              <span className="block text-[11px] font-medium text-[#2D2430]">Tomorrow</span>
              <span className="block text-[9.5px] font-mono-num text-[#5E564E]">
                {formatShortDate(tomorrowKey)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => applyAction(nextMondayKey)}
              className="px-2 py-1.5 rounded-lg border border-dashed border-[#E6CEDB] text-left hover:bg-[#FCF6F9] transition-colors"
              style={{ backgroundColor: targetDate === nextMondayKey ? softColor : '#FFFFFF' }}
            >
              <span className="block text-[11px] font-medium text-[#2D2430]">Next Mon</span>
              <span className="block text-[9.5px] font-mono-num text-[#5E564E]">
                {formatShortDate(nextMondayKey)}
              </span>
            </button>
          </div>

          {/* Date picker target */}
          <label className="block text-[10.5px] text-[#5E564E] mb-1" htmlFor={`move-date-${sourceDateKey}`}>
            Pick any date
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Calendar className="w-3 h-3 text-[#8A7B90] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id={`move-date-${sourceDateKey}`}
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="bunny-input w-full h-7 pl-7 text-[11px] font-mono-num text-[#2D2430]"
              />
            </div>
            <button
              type="button"
              onClick={() => applyAction(targetDate)}
              className="bunny-btn h-7 px-2.5 text-[10.5px] font-medium text-white whitespace-nowrap shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {mode === 'move' ? 'Move' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
