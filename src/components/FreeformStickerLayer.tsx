import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { useAppearance } from '../lib/appearance';

export interface PlacedStickerItem {
  id: string;
  src: string;
  title: string;
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
}

interface FreeformStickerLayerProps {
  stickers: PlacedStickerItem[];
  editable: boolean;
  onChange: (next: PlacedStickerItem[]) => void;
}

function getDefaultPosition(index: number): { x: number; y: number; scale: number; rotate: number } {
  const presets = [
    { x: 84, y: 20, scale: 1, rotate: -6 },
    { x: 86, y: 74, scale: 0.95, rotate: 5 },
    { x: 16, y: 80, scale: 0.95, rotate: -4 },
    { x: 46, y: 18, scale: 0.9, rotate: 3 },
    { x: 74, y: 46, scale: 0.92, rotate: -5 },
  ];
  return presets[index % presets.length];
}

export function FreeformStickerLayer({
  stickers,
  editable,
  onChange,
}: FreeformStickerLayerProps) {
  const { isCat, isBlue, isGreen } = useAppearance();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [springIds, setSpringIds] = useState<Set<string>>(new Set());
  const prevCountRef = useRef(stickers.length);
  const [dragState, setDragState] = useState<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    curX: number;
    curY: number;
  } | null>(null);

  useEffect(() => {
    if (stickers.length > prevCountRef.current) {
      const lastSticker = stickers[stickers.length - 1];
      if (lastSticker) {
        setSpringIds((prev) => new Set(prev).add(lastSticker.id));
        const timer = window.setTimeout(() => {
          setSpringIds((prev) => {
            const next = new Set(prev);
            next.delete(lastSticker.id);
            return next;
          });
        }, 600);
        return () => window.clearTimeout(timer);
      }
    }
    prevCountRef.current = stickers.length;
  }, [stickers]);

  useEffect(() => {
    if (!editable) setSelectedId(null);
  }, [editable]);

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const box = containerRef.current?.getBoundingClientRect();
      if (!box || box.width === 0 || box.height === 0) return;
      const dxPct = ((e.clientX - dragState.startX) / box.width) * 100;
      const dyPct = ((e.clientY - dragState.startY) / box.height) * 100;
      const nextX = Math.max(6, Math.min(94, dragState.origX + dxPct));
      const nextY = Math.max(7, Math.min(93, dragState.origY + dyPct));
      setDragState((prev) => (prev ? { ...prev, curX: nextX, curY: nextY } : null));
    };

    const handleUp = () => {
      setDragState((prev) => {
        if (!prev) return null;
        const nextList = stickers.map((s, idx) => {
          if (s.id !== prev.id) return s;
          const base = getDefaultPosition(idx);
          return {
            ...s,
            x: Number(prev.curX.toFixed(1)),
            y: Number(prev.curY.toFixed(1)),
            scale: s.scale ?? base.scale,
            rotate: s.rotate ?? base.rotate,
          };
        });
        onChange(nextList);
        return null;
      });
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragState, stickers, onChange]);

  if (stickers.length === 0) return null;

  const updateSticker = (id: string, idx: number, patch: Partial<PlacedStickerItem>) => {
    const base = getDefaultPosition(idx);
    onChange(
      stickers.map((s) =>
        s.id === id
          ? {
              ...s,
              x: s.x ?? base.x,
              y: s.y ?? base.y,
              scale: s.scale ?? base.scale,
              rotate: s.rotate ?? base.rotate,
              ...patch,
            }
          : s
      )
    );
  };

  const removeSticker = (id: string) => {
    setSelectedId(null);
    onChange(stickers.filter((s) => s.id !== id));
  };

  return (
    <div
      ref={containerRef}
      onClick={() => {
        if (selectedId) setSelectedId(null);
      }}
      className={`pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-[14px] ${
        selectedId ? 'pointer-events-auto' : ''
      }`}
    >
      {stickers.map((sticker, idx) => {
        const base = getDefaultPosition(idx);
        const isDragging = dragState?.id === sticker.id;
        const x = isDragging ? dragState.curX : (sticker.x ?? base.x);
        const y = isDragging ? dragState.curY : (sticker.y ?? base.y);
        const scale = Math.max(0.55, Math.min(2.0, sticker.scale ?? base.scale));
        const rotate = sticker.rotate ?? base.rotate;
        const isSelected = editable && selectedId === sticker.id;

        return (
          <div
            key={sticker.id}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: `translate(-50%, -50%) rotate(${rotate}deg) scale(${scale})`,
              touchAction: editable ? 'none' : 'auto',
              ['--sticker-rot' as string]: `${rotate}deg`,
            }}
            className={`absolute select-none transition-shadow ${
              springIds.has(sticker.id) ? 'animate-sticker-spring' : ''
            } ${
              editable ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            } ${isSelected ? 'z-40' : 'z-30'}`}
            onClick={(e) => {
              if (!editable) return;
              e.stopPropagation();
              setSelectedId(sticker.id);
            }}
            onPointerDown={(e) => {
              if (!editable) return;
              e.stopPropagation();
              setSelectedId(sticker.id);
              setDragState({
                id: sticker.id,
                startX: e.clientX,
                startY: e.clientY,
                origX: sticker.x ?? base.x,
                origY: sticker.y ?? base.y,
                curX: sticker.x ?? base.x,
                curY: sticker.y ?? base.y,
              });
            }}
          >
            <div
              className={`relative flex items-center justify-center rounded-xl p-1 ${
                isSelected
                  ? 'ring-2 ring-dashed ring-[#5E82B5] dark:ring-[#9DBDF0] bg-white/45 dark:bg-black/25'
                  : ''
              }`}
            >
              <img
                src={sticker.src}
                alt={sticker.title}
                draggable={false}
                referrerPolicy="no-referrer"
                className={`w-16 h-16 sm:w-[74px] sm:h-[74px] object-contain pointer-events-none ${
                  isCat
                    ? 'catty-perch-img'
                    : isBlue || isGreen
                    ? 'theme-doodle-img'
                    : 'mix-blend-multiply drop-shadow-[0_2px_4px_rgba(48,30,20,0.16)] bunny-sticker-dark-safe rounded-xl'
                }`}
              />
            </div>

            {isSelected && (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                style={{ transform: `translate(-50%, 0) rotate(${-rotate}deg) scale(${Math.min(1.2, 1 / scale)})` }}
                className="absolute -bottom-8 left-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/96 dark:bg-[#222024]/96 border border-[#DFCEB8] dark:border-[#565052] shadow-md whitespace-nowrap"
              >
                <button
                  type="button"
                  aria-label="Shrink sticker"
                  onClick={() =>
                    updateSticker(sticker.id, idx, { scale: Math.max(0.55, Number((scale - 0.15).toFixed(2))) })
                  }
                  className="size-5 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 text-[#3D2E25] dark:text-[#F1EDE8]"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  aria-label="Grow sticker"
                  onClick={() =>
                    updateSticker(sticker.id, idx, { scale: Math.min(2.0, Number((scale + 0.15).toFixed(2))) })
                  }
                  className="size-5 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 text-[#3D2E25] dark:text-[#F1EDE8]"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  aria-label="Rotate left"
                  onClick={() => updateSticker(sticker.id, idx, { rotate: rotate - 15 })}
                  className="size-5 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 text-[#3D2E25] dark:text-[#F1EDE8]"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  aria-label="Rotate right"
                  onClick={() => updateSticker(sticker.id, idx, { rotate: rotate + 15 })}
                  className="size-5 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 text-[#3D2E25] dark:text-[#F1EDE8]"
                >
                  <RotateCw className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  aria-label="Remove sticker"
                  onClick={() => removeSticker(sticker.id)}
                  className="size-5 rounded-full flex items-center justify-center hover:bg-[#FAEBF0] dark:hover:bg-[#4A2530] text-[#B94A60]"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
