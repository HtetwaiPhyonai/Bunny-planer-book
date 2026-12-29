import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Book, BookOpen, ChevronLeft, ChevronRight, Hand, Moon, Pause, Play, Rotate3d, RotateCw, Sun, Volume2, VolumeX } from 'lucide-react';
import { ART_ASSETS } from '../types/planner';
import { paperAudio, usePaperSfx } from '../lib/paperAudio';
import { useAppearance } from '../lib/appearance';
import { useLiquidSurface } from './LiquidSurfaceController';
import { CoquetteBow } from './CoquetteBow';

export type RollSide = 'next' | 'prev';

interface Interactive3DBookProps {
  children: React.ReactNode;
  coverColor: string;
  spineColor: string;
  ribbonColor: string;
  accentColor: string;
  prevLabel: string;
  nextLabel: string;
  folioLabel?: string;
  plannerTitle?: string;
  ownerName?: string;
  coverYear?: number;
  motto?: string;
  isReaderMode?: boolean;
  showCenterBinding?: boolean;
  onTurnPrev: () => void;
  onTurnNext: () => void;
  className?: string;
  contentKey?: string | number;
}

interface RollState {
  side: RollSide;
  progress: number; // 0 (flat) -> 1 (fully turned across spine)
  dragging: boolean;
  animating: boolean;
  curlLift: number;
  grabYRatio: number; // 0 (top) -> 1 (bottom) where user grabbed the edge
  velocityFlex: number; // dynamic bend lag from drag speed
}

const BINDING_RING_OFFSETS = [13, 27, 41, 59, 73, 87];
const LEAF_STRIP_COUNT = 10;

interface StripSegment {
  index: number;
  deltaDeg: number; // local bend relative to parent strip
  cumulativeDeg: number; // world angle from flat starting side (0 -> 180)
  shadeAlpha: number; // shadow density at strip center
  shadeStart: number; // interpolated shadow at spine edge of strip
  shadeEnd: number; // interpolated shadow at outer edge of strip
  sheenStart: number; // interpolated lamp sheen at spine edge of strip
  sheenEnd: number; // interpolated lamp sheen at outer edge of strip
}

function samplePaperLighting(deg: number, normPos: number, lift: number): { shade: number; sheen: number } {
  const rad = (deg * Math.PI) / 180;
  const lightDot = Math.cos(rad - 0.34);
  const absLight = Math.abs(lightDot);
  const spineOcclusion = Math.pow(1 - normPos, 2.2) * 0.08 * lift;
  const shade = Math.max(0, (1 - absLight) * 0.2 + spineOcclusion);
  const sheen = Math.max(0, Math.pow(Math.sin(rad), 1.8) * 0.36);
  return { shade, sheen };
}

function computeCurvedPaperStrips(
  progress: number,
  velocityFlex: number
): { spineDeg: number; strips: StripSegment[]; crestXRatio: number } {
  const p = Math.max(0, Math.min(1, progress));
  const lift = Math.sin(p * Math.PI);

  // Soft cosine-like curl arc: stiff near binding, silky curved bow across the free edge
  const spineDeg = Math.max(0, Math.min(180, p * 180 - lift * 20));
  const totalBend =
    lift * (34 * Math.cos(p * Math.PI) + 12) + Math.max(-14, Math.min(14, velocityFlex));

  const weights: number[] = [];
  let weightSum = 0;
  for (let i = 0; i < LEAF_STRIP_COUNT; i++) {
    const t = i / (LEAF_STRIP_COUNT - 1);
    const w = 0.72 + 0.78 * t * t;
    weights.push(w);
    weightSum += w;
  }

  let runningDeg = spineDeg;
  const cumAngles: number[] = [];
  const deltas: number[] = [];
  for (let i = 0; i < LEAF_STRIP_COUNT; i++) {
    const share = totalBend * (weights[i] / weightSum);
    deltas.push(i === 0 ? spineDeg + share : share);
    runningDeg += share;
    cumAngles.push(Math.max(-6, Math.min(186, runningDeg)));
  }

  const strips: StripSegment[] = [];
  for (let i = 0; i < LEAF_STRIP_COUNT; i++) {
    const startDeg = i === 0 ? spineDeg : (cumAngles[i - 1] + cumAngles[i]) * 0.5;
    const endDeg =
      i === LEAF_STRIP_COUNT - 1 ? cumAngles[i] : (cumAngles[i] + cumAngles[i + 1]) * 0.5;
    const startNorm = i / LEAF_STRIP_COUNT;
    const endNorm = (i + 1) / LEAF_STRIP_COUNT;
    const midNorm = (i + 0.5) / LEAF_STRIP_COUNT;

    const lStart = samplePaperLighting(startDeg, startNorm, lift);
    const lMid = samplePaperLighting(cumAngles[i], midNorm, lift);
    const lEnd = samplePaperLighting(endDeg, endNorm, lift);

    strips.push({
      index: i,
      deltaDeg: deltas[i],
      cumulativeDeg: cumAngles[i],
      shadeAlpha: lMid.shade,
      shadeStart: lStart.shade,
      shadeEnd: lEnd.shade,
      sheenStart: lStart.sheen,
      sheenEnd: lEnd.sheen,
    });
  }

  const crestXRatio = Math.max(
    0.06,
    Math.min(0.94, Math.cos((spineDeg + totalBend * 0.45) * (Math.PI / 180)) * 0.5 + 0.5)
  );
  return { spineDeg, strips, crestXRatio };
}

function renderCurvedLeafChain(
  index: number,
  strips: StripSegment[],
  isNext: boolean,
  label: string,
  folioText: string,
  accentColor: string,
  progress: number,
  grabYRatio: number
): React.ReactNode {
  const seg = strips[index];
  if (!seg) return null;

  const isRoot = index === 0;
  const isOuterEdge = index === LEAF_STRIP_COUNT - 1;
  const localAngle = isNext ? -seg.deltaDeg : seg.deltaDeg;
  const twistStrength = (grabYRatio - 0.5) * Math.sin(progress * Math.PI);
  const slightTiltZ = isOuterEdge
    ? twistStrength * (isNext ? -1.1 : 1.1)
    : twistStrength * (isNext ? -0.22 : 0.22);

  const edgeRadiusClass = isOuterEdge
    ? isNext
      ? 'rounded-r-[14px]'
      : 'rounded-l-[14px]'
    : '';
  const backRadiusClass = isOuterEdge
    ? isNext
      ? 'rounded-l-[14px]'
      : 'rounded-r-[14px]'
    : '';

  const slicePercent = (index / (LEAF_STRIP_COUNT - 1)) * 100;
  const totalWidthPct = LEAF_STRIP_COUNT * 100;
  const offsetLeftPct = isNext
    ? -(index * 100)
    : -((LEAF_STRIP_COUNT - 1 - index) * 100);
  const gradDir = isNext ? '90deg' : '270deg';
  const backGradDir = isNext ? '270deg' : '90deg';

  return (
    <div
      key={index}
      className="absolute inset-y-0"
      style={{
        width: isRoot ? `${100 / LEAF_STRIP_COUNT}%` : 'calc(100% + 1.4px)',
        left: isRoot
          ? isNext
            ? '0%'
            : undefined
          : isNext
            ? 'calc(100% - 1.4px)'
            : undefined,
        right: isRoot
          ? isNext
            ? undefined
            : '0%'
          : isNext
            ? undefined
            : 'calc(100% - 1.4px)',
        transformOrigin: isNext ? 'left center' : 'right center',
        transformStyle: 'preserve-3d',
        transform: `rotateY(${localAngle.toFixed(2)}deg) rotateZ(${slightTiltZ.toFixed(2)}deg)`,
        willChange: 'transform',
      }}
    >
      {/* Front paper slice */}
      <div
        className={`absolute inset-0 overflow-hidden paper-cotton-grain ${edgeRadiusClass}`}
        style={{
          backfaceVisibility: 'hidden',
          backgroundColor: '#FFFDFC',
          backgroundPosition: `${slicePercent}% 0`,
          boxShadow: isOuterEdge
            ? isNext
              ? 'inset -2px 0 0 rgba(226,212,221,0.9), inset 0 1px 0 rgba(230,218,226,0.85), inset 0 -1px 0 rgba(230,218,226,0.85)'
              : 'inset 2px 0 0 rgba(226,212,221,0.9), inset 0 1px 0 rgba(230,218,226,0.85), inset 0 -1px 0 rgba(230,218,226,0.85)'
            : 'inset 0 1px 0 rgba(230,218,226,0.75), inset 0 -1px 0 rgba(230,218,226,0.75)',
        }}
      >
        {/* Continuous ghosted sheet graphic spanning the full curved leaf */}
        <div
          className="absolute inset-y-0 flex flex-col justify-between p-5 lg:p-7 opacity-72 pointer-events-none"
          style={{
            width: `${totalWidthPct}%`,
            left: `${offsetLeftPct}%`,
          }}
        >
          <span className="font-mono-num text-[10px] tracking-[0.18em] uppercase text-[#7C6D80]">
            {isNext ? 'Turning forward' : 'Turning back'}
          </span>
          <div className="border-y border-[#ECE1E9] py-4 text-center">
            <p className="font-display italic text-base sm:text-lg text-[#2D2430]">{label}</p>
            <p className="text-[10px] font-mono-num text-[#7C6D80] mt-1">
              {Math.round(progress * 100)}% turned
            </p>
          </div>
          <span className="font-mono-num text-[10px] text-[#8A7B90] text-right">
            {folioText}
          </span>
        </div>

        {/* Smoothly interpolated curvature shading & lamp sheen across strip width */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(${gradDir}, rgba(54,34,48,${seg.shadeStart.toFixed(
              3
            )}) 0%, rgba(54,34,48,${seg.shadeEnd.toFixed(3)}) 100%)`,
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(${gradDir}, rgba(255,255,255,${seg.sheenStart.toFixed(
              3
            )}) 0%, rgba(255,255,255,${seg.sheenEnd.toFixed(3)}) 100%)`,
          }}
        />
      </div>

      {/* Back paper slice (underside seen as page flips across spine) */}
      <div
        className={`absolute inset-0 overflow-hidden paper-dotgrid paper-cotton-grain ${backRadiusClass}`}
        style={{
          backfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          backgroundColor: '#FCF8FA',
          boxShadow: isOuterEdge
            ? isNext
              ? 'inset 2px 0 0 rgba(226,212,221,0.9), inset 0 1px 0 rgba(230,218,226,0.85), inset 0 -1px 0 rgba(230,218,226,0.85)'
              : 'inset -2px 0 0 rgba(226,212,221,0.9), inset 0 1px 0 rgba(230,218,226,0.85), inset 0 -1px 0 rgba(230,218,226,0.85)'
            : 'inset 0 1px 0 rgba(230,218,226,0.75), inset 0 -1px 0 rgba(230,218,226,0.75)',
        }}
      >
        <div
          className="absolute inset-y-0 flex flex-col items-center justify-center p-5 lg:p-7 text-center pointer-events-none"
          style={{
            width: `${totalWidthPct}%`,
            left: isNext
              ? -((LEAF_STRIP_COUNT - 1 - index) * 100) + '%'
              : -(index * 100) + '%',
          }}
        >
          <p
            className="font-mono-num text-[10px] uppercase tracking-[0.18em]"
            style={{ color: accentColor }}
          >
            Opening page
          </p>
          <p className="font-display italic text-lg sm:text-xl text-[#2D2430] mt-1.5">{label}</p>
        </div>

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(${backGradDir}, rgba(54,34,48,${(
              seg.shadeStart * 0.88
            ).toFixed(3)}) 0%, rgba(54,34,48,${(seg.shadeEnd * 0.88).toFixed(3)}) 100%)`,
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(${backGradDir}, rgba(255,255,255,${(
              seg.sheenStart * 0.5
            ).toFixed(3)}) 0%, rgba(255,255,255,${(seg.sheenEnd * 0.5).toFixed(3)}) 100%)`,
          }}
        />
      </div>

      {/* Nest next curved paper strip */}
      {!isOuterEdge &&
        renderCurvedLeafChain(
          index + 1,
          strips,
          isNext,
          label,
          folioText,
          accentColor,
          progress,
          grabYRatio
        )}
    </div>
  );
}

export function Interactive3DBook({
  children,
  coverColor,
  spineColor,
  ribbonColor,
  accentColor,
  prevLabel,
  nextLabel,
  folioLabel,
  plannerTitle = 'Mochi Bunny Planner',
  ownerName = 'Friend',
  coverYear = new Date().getFullYear(),
  motto,
  isReaderMode = false,
  showCenterBinding = true,
  onTurnPrev,
  onTurnNext,
  className = '',
  contentKey,
}: Interactive3DBookProps) {
  const { prefersReducedMotion } = useLiquidSurface();
  const { paperSfxEnabled, togglePaperSfx } = usePaperSfx();
  const { isDark, isCat, isBlue, isGreen, mascot, toggleMode } = useAppearance();
  const displayCoverTitle = mascot.getDisplayTitle(plannerTitle);
  const bookRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{
    side: RollSide;
    startX: number;
    startY: number;
    lastX: number;
    lastProgress: number;
    bookWidth: number;
    pointerId: number;
    moved: boolean;
    grabYRatio: number;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const dampedFlexRef = useRef<number>(0);

  const [isClosed, setIsClosed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [tilt3D, setTilt3D] = useState(true);
  const [hoverSide, setHoverSide] = useState<RollSide | null>(null);
  const [isPressingHand, setIsPressingHand] = useState(false);
  const [roll, setRoll] = useState<RollState | null>(null);
  const [deskHoverTilt, setDeskHoverTilt] = useState({ rx: 0, ry: 0 });
  const [isEditingInside, setIsEditingInside] = useState(false);
  const [autoSpin360, setAutoSpin360] = useState(false);
  const [isDraggingBook3D, setIsDraggingBook3D] = useState(false);
  const [isSpinningOnce, setIsSpinningOnce] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  // Full 360° closed-book 3D orbit state driven via rAF + direct DOM transform for silky 60fps
  const closedStageRef = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef({
    rx: -10,
    ry: -18,
    vx: 0,
    vy: 0,
    dragging: false,
    moved: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
    spinStart: 0,
    spinDuration: 0,
    spinFromY: 0,
    spinToY: 0,
    spinFromX: -10,
    spinToX: -10,
    spinningOneShot: false,
  });
  const orbitRafRef = useRef<number | null>(null);

  const applyOrbitTransform = useCallback((scale = 1) => {
    const el = closedStageRef.current;
    if (!el) return;
    const { rx, ry } = orbitRef.current;
    el.style.transform = `scale(${scale.toFixed(3)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }, []);

  const stopOrbitRaf = useCallback(() => {
    if (orbitRafRef.current !== null) {
      window.cancelAnimationFrame(orbitRafRef.current);
      orbitRafRef.current = null;
    }
  }, []);

  const startSpin360 = useCallback(
    (duration = 1350, targetRx = -10, startScaleBump = false) => {
      const o = orbitRef.current;
      o.vx = 0;
      o.vy = 0;
      o.spinStart = performance.now();
      o.spinDuration = prefersReducedMotion ? 1 : duration;
      o.spinFromY = o.ry;
      o.spinToY = o.ry + 360;
      o.spinFromX = o.rx;
      o.spinToX = targetRx;
      o.spinningOneShot = true;
      setIsSpinningOnce(true);

      stopOrbitRaf();
      const tick = (now: number) => {
        const cur = orbitRef.current;
        if (!cur.spinningOneShot || cur.dragging) {
          orbitRafRef.current = null;
          return;
        }
        const rawT = Math.min(1, (now - cur.spinStart) / cur.spinDuration);
        // Smooth ease-out-quint blended with slight cosine feel so the 360° spin feels weighted like a real cloth book
        const eased = 1 - Math.pow(1 - rawT, 3.2);
        cur.ry = cur.spinFromY + (cur.spinToY - cur.spinFromY) * eased;
        cur.rx = cur.spinFromX + (cur.spinToX - cur.spinFromX) * eased;
        const scale = startScaleBump ? 0.94 + 0.06 * Math.min(1, rawT * 1.4) : 1;
        applyOrbitTransform(scale);

        if (rawT < 1) {
          orbitRafRef.current = window.requestAnimationFrame(tick);
        } else {
          cur.spinningOneShot = false;
          cur.ry = cur.spinToY % 360;
          cur.rx = cur.spinToX;
          applyOrbitTransform(1);
          setIsSpinningOnce(false);
          orbitRafRef.current = null;
        }
      };
      orbitRafRef.current = window.requestAnimationFrame(tick);
    },
    [applyOrbitTransform, prefersReducedMotion, stopOrbitRaf]
  );

  // When closed, run continuous turntable orbit if autoSpin360 is enabled
  useEffect(() => {
    if (!isClosed || !autoSpin360 || isDraggingBook3D || isSpinningOnce || prefersReducedMotion) {
      return;
    }
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      orbitRef.current.ry = (orbitRef.current.ry + dt * 0.045) % 360;
      applyOrbitTransform(1);
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [applyOrbitTransform, autoSpin360, isClosed, isDraggingBook3D, isSpinningOnce, prefersReducedMotion]);

  // Trigger a silky 360° showcase rotation right when closing the book
  useEffect(() => {
    if (!isClosed) {
      stopOrbitRaf();
      setAutoSpin360(false);
      setIsSpinningOnce(false);
      setIsDraggingBook3D(false);
      return;
    }
    orbitRef.current.rx = -10;
    orbitRef.current.ry = -18;
    orbitRef.current.vx = 0;
    orbitRef.current.vy = 0;
    applyOrbitTransform(0.95);
    if (!prefersReducedMotion) {
      const timer = window.setTimeout(() => startSpin360(1350, -10, true), 20);
      return () => window.clearTimeout(timer);
    }
    applyOrbitTransform(1);
  }, [applyOrbitTransform, isClosed, prefersReducedMotion, startSpin360, stopOrbitRaf]);

  useEffect(() => {
    return () => stopOrbitRaf();
  }, [stopOrbitRaf]);

  const handleClosedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stopOrbitRaf();
    const o = orbitRef.current;
    o.dragging = true;
    o.moved = false;
    o.spinningOneShot = false;
    o.pointerId = e.pointerId;
    o.startX = e.clientX;
    o.startY = e.clientY;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
    o.vx = 0;
    o.vy = 0;
    setIsSpinningOnce(false);
    setIsDraggingBook3D(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleClosedPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = orbitRef.current;
    if (!o.dragging || o.pointerId !== e.pointerId) return;
    const dx = e.clientX - o.lastX;
    const dy = e.clientY - o.lastY;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
    if (Math.hypot(e.clientX - o.startX, e.clientY - o.startY) > 6) {
      o.moved = true;
    }
    o.ry += dx * 0.62;
    o.rx = Math.max(-78, Math.min(78, o.rx - dy * 0.45));
    o.vx = dx * 0.55;
    o.vy = -dy * 0.4;
    applyOrbitTransform(1);
  };

  const finishClosedPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = orbitRef.current;
    if (!o.dragging || o.pointerId !== e.pointerId) return;
    o.dragging = false;
    setIsDraggingBook3D(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    // Short tap without dragging opens the diary book back up
    if (!o.moved) {
      setBookClosed(false);
      return;
    }

    // Smooth momentum coast after dragging so spinning 360° feels physical
    if (!prefersReducedMotion && (Math.abs(o.vx) > 0.35 || Math.abs(o.vy) > 0.35)) {
      stopOrbitRaf();
      const coast = () => {
        const cur = orbitRef.current;
        if (cur.dragging || cur.spinningOneShot) {
          orbitRafRef.current = null;
          return;
        }
        cur.ry += cur.vx;
        cur.rx = Math.max(-78, Math.min(78, cur.rx + cur.vy));
        cur.vx *= 0.92;
        cur.vy *= 0.92;
        applyOrbitTransform(1);
        if (Math.abs(cur.vx) > 0.12 || Math.abs(cur.vy) > 0.12) {
          orbitRafRef.current = window.requestAnimationFrame(coast);
        } else {
          cur.vx = 0;
          cur.vy = 0;
          orbitRafRef.current = null;
        }
      };
      orbitRafRef.current = window.requestAnimationFrame(coast);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const cancelAnim = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cancelAnim();
  }, [cancelAnim]);

  const animateRollTo = useCallback(
    (
      side: RollSide,
      fromProgress: number,
      toProgress: number,
      shouldCommit: boolean,
      grabYRatio = 0.65,
      withSlideSound = true
    ) => {
      cancelAnim();

      const distance = Math.abs(toProgress - fromProgress);
      const duration = Math.max(380, Math.min(680, 400 + distance * 290));

      if (withSlideSound) {
        if (shouldCommit) {
          paperAudio.playPaperSlide(side, duration, fromProgress);
        } else {
          paperAudio.playPaperSettleBack();
        }
      }

      if (prefersReducedMotion) {
        setRoll(null);
        setIsPressingHand(false);
        if (shouldCommit) {
          if (side === 'next') onTurnNext();
          else onTurnPrev();
        }
        return;
      }

      const startTime = performance.now();
      let committed = false;

      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / duration);
        // Silky cosine glide blended with soft cubic air-cushion settle
        const cosine = 0.5 - 0.5 * Math.cos(Math.PI * rawT);
        const cubicOut = 1 - Math.pow(1 - rawT, 3);
        const eased = cosine * 0.62 + cubicOut * 0.38;
        const clampedT = Math.max(0, Math.min(1, eased));
        const current = fromProgress + (toProgress - fromProgress) * clampedT;
        const velFlex =
          (shouldCommit ? 1 : -1) * Math.sin(rawT * Math.PI) * Math.min(10, distance * 11);

        setRoll({
          side,
          progress: current,
          dragging: false,
          animating: true,
          curlLift: Math.sin(current * Math.PI),
          grabYRatio,
          velocityFlex: velFlex,
        });

        if (shouldCommit && !committed && current >= 0.72) {
          committed = true;
          if (side === 'next') onTurnNext();
          else onTurnPrev();
        }

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          if (shouldCommit && !committed) {
            if (side === 'next') onTurnNext();
            else onTurnPrev();
          }
          setRoll(null);
          setIsPressingHand(false);
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [cancelAnim, onTurnNext, onTurnPrev, prefersReducedMotion]
  );

  const triggerClickRoll = useCallback(
    (side: RollSide, grabYRatio = 0.72) => {
      if (roll?.animating || isClosed) return;
      paperAudio.playPaperClick(0.95);
      animateRollTo(side, 0.03, 1, true, grabYRatio, true);
    },
    [animateRollTo, isClosed, roll?.animating]
  );

  useEffect(() => {
    const handlePageKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"]'))
      ) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        triggerClickRoll('prev');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        triggerClickRoll('next');
      }
    };

    window.addEventListener('keydown', handlePageKey);
    return () => window.removeEventListener('keydown', handlePageKey);
  }, [triggerClickRoll]);

  const handleZonePointerDown = (side: RollSide, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (roll?.animating || isClosed) return;

    const bookEl = bookRef.current;
    if (!bookEl) return;
    const rect = bookEl.getBoundingClientRect();
    const grabYRatio = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / Math.max(1, rect.height)));

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    paperAudio.playPaperClick(0.9);

    pointerStartRef.current = {
      side,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastProgress: 0.05,
      bookWidth: Math.max(320, rect.width),
      pointerId: e.pointerId,
      moved: false,
      grabYRatio,
    };

    setIsPressingHand(true);
    dampedFlexRef.current = 1.5;
    setRoll({
      side,
      progress: 0.05,
      dragging: true,
      animating: false,
      curlLift: 0.16,
      grabYRatio,
      velocityFlex: 1.5,
    });
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const dx = e.clientX - start.startX;
    const dy = e.clientY - start.startY;
    if (Math.hypot(dx, dy) > 8) {
      start.moved = true;
    }

    const directionalDrag = start.side === 'next' ? -dx : dx;
    const span = start.bookWidth * 0.54;
    const progress = Math.max(0.02, Math.min(1, directionalDrag / span));
    const deltaP = progress - start.lastProgress;
    start.lastProgress = progress;
    start.lastX = e.clientX;

    if (start.moved) {
      paperAudio.playDragRustle(Math.abs(deltaP), progress);
    }

    const targetFlex = Math.max(-12, Math.min(12, deltaP * 180));
    dampedFlexRef.current = dampedFlexRef.current * 0.65 + targetFlex * 0.35;

    setRoll({
      side: start.side,
      progress,
      dragging: true,
      animating: false,
      curlLift: Math.sin(progress * Math.PI),
      grabYRatio: start.grabYRatio,
      velocityFlex: dampedFlexRef.current,
    });
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    pointerStartRef.current = null;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    const currentProgress = roll?.progress ?? 0.05;

    if (!start.moved) {
      animateRollTo(start.side, 0.05, 1, true, start.grabYRatio, true);
      return;
    }

    if (currentProgress >= 0.26) {
      animateRollTo(start.side, currentProgress, 1, true, start.grabYRatio, true);
    } else {
      animateRollTo(start.side, currentProgress, 0, false, start.grabYRatio, true);
    }
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      isClosed ||
      !isDesktop ||
      !tilt3D ||
      prefersReducedMotion ||
      isEditingInside ||
      roll?.dragging ||
      e.pointerType === 'touch' ||
      (e.target instanceof Element &&
        e.target.closest('input, textarea, select, [data-book-scroll]'))
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setDeskHoverTilt({
      rx: -ny * 1.1,
      ry: nx * 1.2,
    });
  };

  const resetDeskTilt = () => {
    setDeskHoverTilt({ rx: 0, ry: 0 });
  };

  const active3DRotateX =
    !isDesktop || !tilt3D || prefersReducedMotion || isEditingInside
      ? 0
      : (isClosed ? 4.5 : isReaderMode ? 1.6 : 0.8) + deskHoverTilt.rx;
  const active3DRotateY =
    !isDesktop || !tilt3D || prefersReducedMotion || isEditingInside ? 0 : deskHoverTilt.ry;

  const isNextRolling = roll?.side === 'next';
  const isPrevRolling = roll?.side === 'prev';
  const curvedLeaf = roll ? computeCurvedPaperStrips(roll.progress, roll.velocityFlex) : null;

  const setBookClosed = useCallback((closed: boolean) => {
    paperAudio.playBookCover(!closed);
    setIsClosed(closed);
  }, []);

  return (
    <div className={`relative w-full ${className}`}>
      {/* Handcrafted Stitched Leather Desk Pad framing the 3D Diary Book */}
      <div
        className="relative w-full overflow-hidden rounded-[24px] sm:rounded-[30px] p-3 sm:p-4 lg:p-5 diary-desk-mat"
        style={{ perspective: isDesktop ? '2400px' : 'none' }}
        onPointerMove={handleBookPointerMove}
        onPointerLeave={() => {
          resetDeskTilt();
          if (!isPressingHand) setHoverSide(null);
        }}
        onFocusCapture={(e) => {
          const tag = (e.target as HTMLElement).tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
            setIsEditingInside(true);
          }
        }}
        onBlurCapture={() => {
          setIsEditingInside(false);
        }}
      >
        {/* Double-row hand-stitched saddle seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-[9px] rounded-[22px] border border-dashed leather-desk-seam"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-[13px] rounded-[18px] border border-[#FFF4E0]/12"
        />

        {/* Stitched triangular leather corner blotter pockets */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute top-0 left-0 w-14 h-14 leather-corner-tab"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        >
          <span className="absolute top-1.5 left-1.5 w-8 h-[1px] rotate-[-45deg] origin-top-left border-t border-dashed border-[#FFF2DC]/45" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute top-0 right-0 w-14 h-14 leather-corner-tab"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute bottom-0 left-0 w-14 h-14 leather-corner-tab"
          style={{ clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute bottom-0 right-0 w-14 h-14 leather-corner-tab"
          style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
        />

        {/* Subtle resting studio stationery accents on the leather desk pad */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex items-center gap-1.5 absolute bottom-3 left-6 text-[9px] font-mono-num tracking-[0.22em] uppercase select-none"
          style={{
            color: isCat
              ? 'rgba(244,242,236,0.42)'
              : isBlue
              ? 'rgba(218,234,255,0.52)'
              : isGreen
              ? 'rgba(244,238,214,0.52)'
              : 'rgba(255,238,214,0.48)',
          }}
        >
          <span>{isCat ? '✦' : isBlue ? '★' : isGreen ? '✿' : '♡'}</span>
          <span>
            {coverYear}{' '}
            {isBlue
              ? 'Think Positive Folio'
              : isGreen
              ? 'Garden Bunny Folio'
              : 'Leather Folio'}
          </span>
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 180 24"
          className="pointer-events-none hidden xl:block absolute top-3.5 left-8 w-32 h-4 opacity-85 drop-shadow-[0_3px_4px_rgba(0,0,0,0.42)] -rotate-[4deg]"
        >
          {/* Minimalist fountain pen resting on the leather pad */}
          <rect
            x="24"
            y="8"
            width="112"
            height="8"
            rx="4"
            fill={isCat ? '#EAE8E2' : isBlue ? '#DCE8FA' : isGreen ? '#FCF6E6' : '#F6ECE0'}
          />
          <rect
            x="132"
            y="8"
            width="10"
            height="8"
            fill={isCat || isBlue ? '#B8C4D8' : '#D4AF6A'}
          />
          <polygon
            points="142,8 172,12 142,16"
            fill={isCat || isBlue ? '#D2DCEC' : '#D9B675'}
          />
          <line x1="154" y1="12" x2="171" y2="12" stroke="#2D2420" strokeWidth="0.9" />
          <rect
            x="34"
            y="5.5"
            width="44"
            height="2.4"
            rx="1.2"
            fill={isCat || isBlue ? '#D2DCEC' : '#D9B675'}
          />
          <rect
            x="16"
            y="8.5"
            width="12"
            height="7"
            rx="3.5"
            fill={isCat ? '#3A3A3D' : isBlue ? '#243352' : isGreen ? '#EA6A20' : '#6A4434'}
          />
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:flex items-center gap-1 absolute top-2.5 right-8 rotate-[6deg] opacity-90"
        >
          <span
            className="w-8 h-3 rounded-[2px] border border-dashed shadow-xs"
            style={{
              backgroundColor: isCat
                ? '#EFECE6'
                : isBlue
                ? '#DCE8FA'
                : isGreen
                ? '#FCF9F2'
                : '#FBF2E4',
              borderColor: isCat
                ? '#2A2A2C'
                : isBlue
                ? '#5E82B5'
                : isGreen
                ? '#4E6B33'
                : '#C89E7E',
            }}
          />
          <span
            className="w-5 h-5 rounded-full border-2 -ml-3 shadow-xs"
            style={{
              borderColor: isCat ? '#E0DFDA' : isBlue ? '#C6D6EE' : '#D9B675',
              backgroundColor: 'transparent',
            }}
          />
        </div>

        {isClosed ? (
          /* ================= CLOSED 3D VOLUMETRIC 360° HARDCOVER DIARY ================= */
          (() => {
            const bookW = isDesktop ? 316 : 256;
            const bookH = isDesktop ? 426 : 348;
            const bookD = isDesktop ? 46 : 38;
            const halfW = bookW / 2;
            const halfH = bookH / 2;
            const halfD = bookD / 2;
            const coverBg = isCat
              ? 'linear-gradient(155deg, #1F1F21 0%, #151517 55%, #2A2A2D 145%)'
              : isBlue
              ? 'linear-gradient(155deg, #4E72A6 0%, #2D4872 58%, #223759 145%)'
              : isGreen
              ? 'linear-gradient(155deg, #5F823E 0%, #4E6B33 58%, #364B23 145%)'
              : `linear-gradient(145deg, ${coverColor} 0%, ${coverColor} 48%, ${spineColor} 145%)`;
            const spineBg = isCat
              ? 'linear-gradient(90deg, #141416 0%, #2B2B2E 45%, #161618 100%)'
              : isBlue
              ? 'linear-gradient(90deg, #1E3250 0%, #3E5F92 48%, #223656 100%)'
              : isGreen
              ? 'linear-gradient(90deg, #324621 0%, #58783A 48%, #364B23 100%)'
              : `linear-gradient(90deg, ${spineColor} 0%, ${coverColor} 48%, ${spineColor} 100%)`;
            const elasticBg = isCat
              ? 'linear-gradient(90deg, rgba(0,0,0,0.35) 0%, #F2F2EE 24%, #F2F2EE 76%, rgba(0,0,0,0.35) 100%)'
              : `linear-gradient(90deg, rgba(32,16,26,0.18) 0%, ${ribbonColor} 22%, ${ribbonColor} 78%, rgba(32,16,26,0.22) 100%)`;
            const paperEdgeH =
              'repeating-linear-gradient(90deg, #FCF8FA 0px, #FCF8FA 1.8px, #DFD1DA 1.8px, #DFD1DA 3px)';
            const paperEdgeV =
              'repeating-linear-gradient(180deg, #FCF8FA 0px, #FCF8FA 1.8px, #DFD1DA 1.8px, #DFD1DA 3px)';

            return (
              <div className="relative flex flex-col items-center justify-center py-9 sm:py-12 select-none">
                {/* Grounded studio cast shadow beneath floating 360° book */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-16 w-[230px] sm:w-[300px] h-11 rounded-[100%]"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(22, 14, 20, 0.42) 0%, rgba(22, 14, 20, 0.14) 55%, transparent 78%)',
                  }}
                />

                {/* 3D Perspective Stage — Drag anywhere to spin 360°, tap to open */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`${plannerTitle} closed hardcover diary. Drag to rotate 360 degrees or tap to open.`}
                  data-book-hand={isDraggingBook3D ? 'grabbing' : 'grab'}
                  onPointerDown={handleClosedPointerDown}
                  onPointerMove={handleClosedPointerMove}
                  onPointerUp={finishClosedPointerDrag}
                  onPointerCancel={finishClosedPointerDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setBookClosed(false);
                    }
                  }}
                  className="relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-8 rounded-3xl"
                  style={{
                    width: bookW,
                    height: bookH,
                    perspective: '1800px',
                    perspectiveOrigin: '50% 48%',
                  }}
                >
                  <div
                    ref={closedStageRef}
                    className="relative"
                    style={{
                      width: bookW,
                      height: bookH,
                      transformStyle: 'preserve-3d',
                      transform: 'rotateX(-10deg) rotateY(-18deg)',
                      willChange: 'transform',
                    }}
                  >
                    {/* 1. FRONT HARDCOVER BOARD (+Z) */}
                    <div
                      className="absolute inset-0 rounded-l-[10px] rounded-r-[20px] overflow-hidden diary-cloth-texture flex flex-col justify-between p-5 sm:p-7 pl-10 sm:pl-12"
                      style={{
                        transform: `translateZ(${halfD}px)`,
                        backfaceVisibility: 'hidden',
                        background: coverBg,
                        boxShadow:
                          'inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -4px 12px rgba(20,20,22,0.35)',
                      }}
                    >
                      {/* Stitched cloth spine hinge shadow on left */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-7 sm:w-8"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(16,16,18,0.42) 0%, rgba(255,255,255,0.16) 40%, rgba(16,16,18,0.22) 78%, rgba(16,16,18,0) 100%)',
                        }}
                      >
                        {[18, 50, 82].map((pct) => (
                          <span
                            key={pct}
                            className="block absolute left-0 right-1 h-[3px] rounded-full bg-white/25"
                            style={{ top: `${pct}%` }}
                          />
                        ))}
                      </div>

                      {/* Vertical elastic diary closure band + clasp badge */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-6 sm:right-7 w-4 sm:w-5"
                        style={{
                          background: elasticBg,
                          boxShadow: '2px 0 8px rgba(0,0,0,0.28), -2px 0 6px rgba(0,0,0,0.16)',
                        }}
                      >
                        <div className="w-full h-full flex items-center justify-center">
                          <span
                            className={`w-6 h-8 rounded-full border shadow-sm flex items-center justify-center ${
                              isCat
                                ? 'border-[#1E1E1E] bg-gradient-to-br from-[#2C2C2E] to-[#0E0E10]'
                                : 'border-[#F5E6C4]/80 bg-gradient-to-br from-[#F7ECCF] to-[#D4B67B]'
                            }`}
                          >
                            <span
                              className={`text-[8px] leading-none ${
                                isCat ? 'text-[#F5F5F2]' : 'w-1.5 h-1.5 rounded-full bg-[#7A5B2C]/65'
                              }`}
                            >
                              {isCat ? '✦' : ''}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Debossed inner frame */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-3.5 bottom-3.5 left-9 right-12 rounded-[14px] border ${
                          isCat ? 'border-[#F5F5F2]/55' : 'border-[#F7EED8]/45'
                        }`}
                      />

                      {/* Top Cover Stamp */}
                      <div className="relative z-10 pr-7">
                        <p className="font-mono-num text-[9px] tracking-[0.24em] uppercase text-[#FFF9EE]/85 flex items-center gap-1">
                          {(isCat || isBlue || isGreen) && (
                            <span>{isCat ? '✦' : isBlue ? '★' : '✿'}</span>
                          )}
                          <span>
                            {coverYear}{' '}
                            {isCat
                              ? 'Daily Planner'
                              : isBlue
                              ? 'Weekly & Daily'
                              : isGreen
                              ? 'Daily Planner'
                              : 'Personal Diary'}
                          </span>
                        </p>
                        <h2 className="font-display text-lg sm:text-xl leading-tight text-[#FFFBF4] mt-1 tracking-tight drop-shadow-xs">
                          {displayCoverTitle}
                        </h2>
                      </div>

                      {/* Framed Mascot Hero Illustration */}
                      <div className="relative z-10 mr-7 my-1.5">
                        {isCat && (
                          <CoquetteBow
                            invert
                            className="absolute -top-3.5 -right-2 w-10 h-8 z-20 rotate-12"
                          />
                        )}
                        {isBlue && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-2 -right-1 z-20 px-1.5 py-0.5 rounded-full bg-[#DCE8FA] text-[#243352] text-[8.5px] font-medium border border-[#8A9CB4] rotate-3 shadow-xs"
                          >
                            Think Positive
                          </span>
                        )}
                        {isGreen && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-2 -right-1 z-20 px-1.5 py-0.5 rounded-full bg-[#EA6A20] text-white text-[8.5px] font-medium border border-[#3F4D34] -rotate-2 shadow-xs"
                          >
                            progress
                          </span>
                        )}
                        <div
                          className={`aspect-[4/3.6] w-full rounded-[16px] overflow-hidden border-[3px] shadow-md flex items-center justify-center ${
                            isCat
                              ? 'border-[#F5F5F2] bg-white p-4'
                              : isBlue
                              ? 'border-[#DCE8FA] bg-white p-4'
                              : isGreen
                              ? 'border-[#FCFAF3] bg-[#FCFAF3] p-3.5'
                              : 'border-[#FFF8EC]/85 bg-[#FAF5F7]'
                          }`}
                        >
                          {coverFailed ? (
                            <div className="w-full h-full flex items-center justify-center bg-[#FAF5F7] text-[#5E564E] font-display italic text-base px-3 text-center">
                              {displayCoverTitle}
                            </div>
                          ) : (
                            <img
                              src={mascot.coverHero}
                              alt={mascot.coverAlt}
                              draggable={false}
                              referrerPolicy="no-referrer"
                              onError={() => setCoverFailed(true)}
                              className={`w-full h-full pointer-events-none ${
                                isCat || isBlue || isGreen
                                  ? 'object-contain mix-blend-multiply'
                                  : 'object-cover object-center'
                              }`}
                            />
                          )}
                        </div>
                      </div>

                      {/* Owner Ex Libris Nameplate */}
                      <div
                        className={`relative z-10 mr-7 rounded-xl px-3 py-2 shadow-xs border ${
                          isCat
                            ? 'bg-[#FFFFFF] border-[#1F1F1F]'
                            : isBlue
                            ? 'bg-[#FFFFFF] border-[#8A9CB4]'
                            : isGreen
                            ? 'bg-[#FCFAF3] border-[#3F4D34]'
                            : 'bg-[#FFFBF4]/94 border-[#E7DAC3]'
                        }`}
                      >
                        <p className="font-mono-num text-[8px] uppercase tracking-[0.2em] text-[#7D6C7C] flex items-center gap-1">
                          {isCat && <span>♥</span>}
                          {isBlue && <span className="text-[#5E82B5]">★</span>}
                          {isGreen && <span className="text-[#EA6A20]">✿</span>}
                          <span>Ex Libris · Belongs to</span>
                        </p>
                        <p className="font-display text-sm font-medium text-[#2D2430] truncate mt-0.5">
                          {ownerName || 'Friend'}
                        </p>
                        {motto && (
                          <p className="font-display italic text-[10px] text-[#5E564E] truncate mt-0.5">
                            &ldquo;{motto}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 2. BACK HARDCOVER BOARD (-Z, visible at 180°) */}
                    <div
                      className="absolute inset-0 rounded-r-[10px] rounded-l-[20px] overflow-hidden diary-cloth-texture flex flex-col items-center justify-between p-6 sm:p-8"
                      style={{
                        transform: `rotateY(180deg) translateZ(${halfD}px)`,
                        backfaceVisibility: 'hidden',
                        background: coverBg,
                        boxShadow:
                          'inset 0 1px 0 rgba(255,255,255,0.26), inset 0 -4px 12px rgba(20,20,22,0.36)',
                      }}
                    >
                      {/* Wrapping elastic closure band on back cover */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-6 sm:left-7 w-4 sm:w-5"
                        style={{
                          background: elasticBg,
                          boxShadow: '2px 0 8px rgba(0,0,0,0.26), -2px 0 6px rgba(0,0,0,0.16)',
                        }}
                      />

                      {/* Debossed back frame */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-4 bottom-4 left-12 right-6 rounded-[14px] border border-dashed ${
                          isCat ? 'border-[#F5F5F2]/45' : 'border-[#F7EED8]/42'
                        }`}
                      />

                      <p className="relative z-10 font-mono-num text-[9px] uppercase tracking-[0.26em] text-[#FFF9EE]/75 pl-6">
                        {isCat ? '✦ Back Cover ✦' : isBlue ? '★ Cloud Edition ★' : isGreen ? '✿ Garden Edition ✿' : '♡ Keepsake Edition ♡'}
                      </p>

                      {/* Center debossed emblem medallion */}
                      <div className="relative z-10 pl-6 flex flex-col items-center gap-3 text-center">
                        <div
                          className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full p-2.5 border-2 shadow-inner flex items-center justify-center ${
                            isCat
                              ? 'bg-white border-[#F5F5F2]'
                              : isBlue
                              ? 'bg-white border-[#DCE8FA]'
                              : isGreen
                              ? 'bg-[#FCFAF3] border-[#FCFAF3]'
                              : 'bg-[#FFFBF4]/92 border-[#F5E6C4]'
                          }`}
                        >
                          <img
                            src={mascot.stickerPeeking}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="w-full h-full object-contain mix-blend-multiply pointer-events-none"
                          />
                        </div>
                        <div>
                          <p className="font-display italic text-base text-[#FFFBF4] drop-shadow-xs">
                            {motto || (isBlue ? 'Think Positive' : isGreen ? 'progress not perfection' : 'Little moments matter')}
                          </p>
                          <p className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#FFF9EE]/70 mt-1">
                            {coverYear} · {ownerName || 'Personal Diary'}
                          </p>
                        </div>
                      </div>

                      {/* Subtle colophon footer */}
                      <div className="relative z-10 pl-6 w-full flex items-center justify-between text-[8.5px] font-mono-num uppercase tracking-[0.18em] text-[#FFF9EE]/65">
                        <span>{displayCoverTitle}</span>
                        <span>365 Days</span>
                      </div>
                    </div>

                    {/* 3. LEFT SPINE (-X, visible at 90°) */}
                    <div
                      className="absolute top-0 flex flex-col items-center justify-between py-6 overflow-hidden diary-cloth-texture"
                      style={{
                        left: '50%',
                        width: bookD,
                        height: bookH,
                        marginLeft: -halfD,
                        transform: `rotateY(-90deg) translateZ(${halfW}px)`,
                        backfaceVisibility: 'hidden',
                        background: spineBg,
                        boxShadow: 'inset 0 0 10px rgba(0,0,0,0.28)',
                      }}
                    >
                      {/* Top raised sewing band */}
                      <div className="w-full flex flex-col items-center gap-1.5">
                        <span className="text-[11px] text-[#FFF9EE]/85">
                          {isCat ? '✦' : isBlue ? '★' : isGreen ? '✿' : '♡'}
                        </span>
                        <span className="block w-full h-[4px] bg-white/22 shadow-xs" />
                      </div>

                      {/* Vertical debossed book title along the spine */}
                      <p
                        className="font-display text-xs sm:text-sm tracking-[0.16em] text-[#FFFBF4]/92 whitespace-nowrap drop-shadow-xs"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                      >
                        {displayCoverTitle}
                      </p>

                      {/* Bottom raised band + year stamp */}
                      <div className="w-full flex flex-col items-center gap-2">
                        <span className="block w-full h-[4px] bg-white/22 shadow-xs" />
                        <span className="font-mono-num text-[9px] tracking-[0.18em] text-[#FFF9EE]/80">
                          {coverYear}
                        </span>
                      </div>
                    </div>

                    {/* 4. RIGHT FORE-EDGE (+X, visible at 270°) */}
                    <div
                      className="absolute top-0 overflow-hidden"
                      style={{
                        left: '50%',
                        width: bookD,
                        height: bookH,
                        marginLeft: -halfD,
                        transform: `rotateY(90deg) translateZ(${halfW}px)`,
                        backfaceVisibility: 'hidden',
                        background: paperEdgeH,
                        boxShadow:
                          'inset 3px 0 0 rgba(0,0,0,0.16), inset -3px 0 0 rgba(0,0,0,0.16), inset 0 6px 10px rgba(54,32,44,0.12), inset 0 -6px 10px rgba(54,32,44,0.12)',
                      }}
                    >
                      {/* Cover lip borders along left & right edges of page block */}
                      <div
                        className="absolute inset-y-0 left-0 w-[4px]"
                        style={{ background: coverBg }}
                      />
                      <div
                        className="absolute inset-y-0 right-0 w-[4px]"
                        style={{ background: coverBg }}
                      />
                      {/* Tucked elastic strap crossing center fore-edge */}
                      <div
                        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 opacity-90 shadow-xs"
                        style={{ background: isCat ? '#F2F2EE' : ribbonColor }}
                      />
                    </div>

                    {/* 5. TOP PAGE EDGE (+Y up) */}
                    <div
                      className="absolute left-0 overflow-hidden"
                      style={{
                        top: '50%',
                        width: bookW,
                        height: bookD,
                        marginTop: -halfD,
                        transform: `rotateX(90deg) translateZ(${halfH}px)`,
                        backfaceVisibility: 'hidden',
                        background: paperEdgeV,
                        boxShadow:
                          'inset 0 3px 0 rgba(0,0,0,0.14), inset 0 -3px 0 rgba(0,0,0,0.14)',
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[4px]" style={{ background: coverBg }} />
                      <div className="absolute inset-x-0 bottom-0 h-[4px]" style={{ background: coverBg }} />
                      {/* Woven headband cap at spine edge */}
                      <div
                        className="absolute inset-y-0 left-0 w-3"
                        style={{
                          background: `repeating-linear-gradient(180deg, ${coverColor} 0px, ${coverColor} 3px, #FFF6E8 3px, #FFF6E8 5px)`,
                        }}
                      />
                    </div>

                    {/* 6. BOTTOM PAGE EDGE (-Y down) + hanging ribbon tail */}
                    <div
                      className="absolute left-0"
                      style={{
                        top: '50%',
                        width: bookW,
                        height: bookD,
                        marginTop: -halfD,
                        transform: `rotateX(-90deg) translateZ(${halfH}px)`,
                        backfaceVisibility: 'hidden',
                        background: paperEdgeV,
                        boxShadow:
                          'inset 0 3px 0 rgba(0,0,0,0.18), inset 0 -3px 0 rgba(0,0,0,0.18)',
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[4px]" style={{ background: coverBg }} />
                      <div className="absolute inset-x-0 bottom-0 h-[4px]" style={{ background: coverBg }} />
                      <div
                        className="absolute inset-y-0 left-0 w-3"
                        style={{
                          background: `repeating-linear-gradient(180deg, ${coverColor} 0px, ${coverColor} 3px, #FFF6E8 3px, #FFF6E8 5px)`,
                        }}
                      />
                      {/* Silk bookmark ribbon tail draping out of bottom page edge */}
                      <div
                        className="absolute right-[24%] top-1/2 w-5 h-10 -translate-y-1/2 shadow-sm"
                        style={{
                          backgroundColor: ribbonColor,
                          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                          transform: 'rotateX(82deg) translateY(16px)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <p className="mt-7 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#FFF4E8]/90 drop-shadow-xs">
                  <Hand className="w-3 h-3 text-[#F6DFB6]" />
                  Drag to spin 360° · Tap to open
                </p>
              </div>
            );
          })()
        ) : (
          /* ================= OPEN 3D HARDCOVER DIARY BOOK SPREAD ================= */
          <div className={`relative pt-1 pb-2 ${prefersReducedMotion ? '' : 'animate-book-open'}`}>
            {/* Grounded desk cast shadow beneath the open hardcover diary */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute inset-x-4 -bottom-2 h-14 rounded-[100%] opacity-65 transition-transform duration-300"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(52, 28, 42, 0.28) 0%, rgba(52, 28, 42, 0.1) 56%, transparent 80%)',
                transform: tilt3D && !prefersReducedMotion ? 'translateY(8px) scale(0.99)' : 'none',
              }}
            />

            {/* Tilted 3D Hardcover Diary Assembly */}
            <div
              ref={bookRef}
              className={`open-book-frame relative mx-auto box-border transition-transform ease-out ${
                roll?.dragging ? 'duration-75' : 'duration-300'
              }`}
              style={{
                transform:
                  isDesktop && (active3DRotateX !== 0 || active3DRotateY !== 0)
                    ? `rotateX(${active3DRotateX.toFixed(2)}deg) rotateY(${active3DRotateY.toFixed(2)}deg)`
                    : 'none',
              }}
            >
              {/* Textured full-grain leather folio with double saddle-stitch & metal corner mounts */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[26px] diary-leather-texture"
                style={{
                  backgroundColor: isCat
                    ? '#19191B'
                    : isBlue
                    ? '#2A4064'
                    : isGreen
                    ? '#3F562C'
                    : coverColor,
                  boxShadow:
                    '0 28px 54px -18px rgba(24, 12, 10, 0.56), inset 0 1.5px 0 rgba(255,244,224,0.34), inset 0 -6px 14px rgba(22, 10, 12, 0.42)',
                }}
              >
                <div className="absolute inset-[8px] rounded-[20px] border border-dashed border-[#FFF4DE]/72" />
                <div className="absolute inset-[12px] rounded-[16px] border border-[#FFF4DE]/22" />

                {/* 4 antique brass / brushed silver corner protectors */}
                <span className="absolute -top-[1px] -left-[1px] w-7 h-7 rounded-tl-[26px] rounded-br-[12px] folio-corner-metal opacity-92" style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} />
                <span className="absolute -top-[1px] -right-[1px] w-7 h-7 rounded-tr-[26px] rounded-bl-[12px] folio-corner-metal opacity-92" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }} />
                <span className="absolute -bottom-[1px] -left-[1px] w-7 h-7 rounded-bl-[26px] rounded-tr-[12px] folio-corner-metal opacity-92" style={{ clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }} />
                <span className="absolute -bottom-[1px] -right-[1px] w-7 h-7 rounded-br-[26px] rounded-tl-[12px] folio-corner-metal opacity-92" style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }} />
              </div>

              {/* Peeking decorative index tabs behind right page stack */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:flex flex-col gap-2.5 absolute top-[72px] -right-[7px] z-[2]"
              >
                {(isCat
                  ? ['#F4F2EC', '#3A3A3D', '#E2DFD9', '#1F1F21']
                  : isBlue
                  ? ['#DCE8FA', '#8EB2E4', '#C4D6F0', '#2D4872']
                  : isGreen
                  ? ['#4E6B33', '#EA6A20', '#DCE6CE', '#F4C18A']
                  : ['#E9C7C4', '#C3CAAE', '#F0DFC2', '#D4C6DC']
                ).map((tabBg, idx) => (
                  <span
                    key={idx}
                    className="block w-3 h-7 rounded-r-md shadow-xs border border-black/10"
                    style={{ backgroundColor: tabBg }}
                  />
                ))}
              </div>

              {/* Layered paper edge under the spread */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[14px] inset-y-[14px] rounded-[18px] z-[1]"
                style={{
                  background: '#E8DAD0',
                  boxShadow: '0 4px 0 #F7F1E9, 0 7px 0 #D7C8BD, 0 9px 10px rgba(48, 26, 40, 0.22)',
                }}
              />

              {/* Stacked left & right cotton page fore-edges giving physical book thickness */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden sm:block absolute top-[22px] bottom-[22px] left-[9px] w-[11px] rounded-l-[10px] diary-page-stack-left z-[4]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none hidden sm:block absolute top-[22px] bottom-[22px] right-[9px] w-[11px] rounded-r-[10px] diary-page-stack-right z-[4]"
              />

              {/* Stitched leather pen loop + tucked mini gold stylus on upper right edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden sm:flex items-center justify-center absolute -right-[9px] bottom-[88px] z-20 w-5 h-9 rounded-r-md border border-[#FFF1D1]/45"
                style={{
                  background: isCat
                    ? 'linear-gradient(90deg, #18181A, #333336 60%, #161618)'
                    : isBlue
                    ? 'linear-gradient(90deg, #243352, #3A5888 60%, #1E2E48)'
                    : isGreen
                    ? 'linear-gradient(90deg, #374B26, #4E6B33 60%, #2C3D1F)'
                    : `linear-gradient(90deg, ${spineColor}, ${coverColor} 60%, ${spineColor})`,
                  boxShadow: '2px 3px 6px rgba(20, 12, 14, 0.34)',
                }}
              >
                <span
                  className="block w-[4px] h-16 -my-4 rounded-full shadow-xs"
                  style={{
                    background: isCat || isBlue
                      ? 'linear-gradient(90deg, #D9D9D3, #FFFFFF 50%, #9E9E98)'
                      : 'linear-gradient(90deg, #C7A462, #FBF0D3 50%, #A98344)',
                  }}
                />
              </div>

              {/* Magnetic snap strap on the outer fore-edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-1/2 z-20 h-11 w-6 -translate-y-1/2 translate-x-1/3 rounded-r-md border border-[#FFF1D1]/45"
                style={{
                  background: isCat
                    ? 'linear-gradient(90deg, #18181A, #2C2C30 45%, #18181A)'
                    : isBlue
                    ? 'linear-gradient(90deg, #243352, #3A5888 45%, #243352)'
                    : isGreen
                    ? 'linear-gradient(90deg, #C95614, #EA6A20 45%, #C95614)'
                    : `linear-gradient(90deg, ${spineColor}, ${coverColor} 45%, ${spineColor})`,
                  boxShadow: '2px 3px 7px rgba(25, 14, 20, 0.36)',
                }}
              >
                <span
                  className={`absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-sm ${
                    isCat || isBlue
                      ? 'border-white/80 bg-gradient-to-br from-[#F5F5F0] to-[#A6A6A0]'
                      : 'border-[#FFF1D1]/80 bg-gradient-to-br from-[#F7ECCF] to-[#C7A96F]'
                  }`}
                />
              </div>

              {/* Inner Live Open-Book Spread (no preserve-3d here so nested overflow-y scrolling works everywhere) */}
              <div
                key={contentKey}
                className="open-book-content absolute inset-[18px] z-10 rounded-[14px] bg-white book-shadow-3d"
              >
                {children}

                {/* AUTHENTIC DIARY BOOK CENTER BINDING (replaces flat middle line) */}
                {showCenterBinding && (
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-20 z-[18]"
                >
                  {/* Deep concave curved center valley shadow */}
                  <div className="absolute inset-0 diary-center-valley" />

                  {/* Crisp center diary fold seam */}
                  <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#3A2331]/28" />

                  {/* Top & Bottom woven headband cloth caps */}
                  <div
                    className="absolute -top-[4px] left-1/2 -translate-x-1/2 w-9 h-[7px] rounded-t-sm shadow-xs"
                    style={{
                      background: `repeating-linear-gradient(90deg, ${coverColor} 0px, ${coverColor} 3px, #FFF6E8 3px, #FFF6E8 5px)`,
                    }}
                  />
                  <div
                    className="absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-9 h-[7px] rounded-b-sm shadow-xs"
                    style={{
                      background: `repeating-linear-gradient(90deg, ${coverColor} 0px, ${coverColor} 3px, #FFF6E8 3px, #FFF6E8 5px)`,
                    }}
                  />

                  {/* Subtle continuous silk bookmark cord tucked inside the valley */}
                  <div
                    className="absolute inset-y-0 left-[calc(50%+3px)] w-[3px] opacity-80"
                    style={{
                      background: `linear-gradient(90deg, rgba(0,0,0,0.12), ${ribbonColor}, rgba(255,255,255,0.22))`,
                    }}
                  />

                  {/* 6 Sewn Diary Binding Rings & Recessed Margin Eyelets */}
                  {BINDING_RING_OFFSETS.map((pct) => (
                    <div
                      key={pct}
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-between w-[42px]"
                      style={{ top: `${pct}%` }}
                    >
                      {/* Left punched margin eyelet */}
                      <span
                        className="w-[7px] h-[7px] rounded-full bg-[#3A2633]/45 shrink-0"
                        style={{
                          boxShadow: 'inset 0 1px 2px rgba(24,12,20,0.55), 0 0 0 1px rgba(255,255,255,0.7)',
                        }}
                      />
                      {/* Champagne brass-tone curved diary binding ring spanning the middle */}
                      <span
                        className="absolute left-[4px] right-[4px] h-[5px] rounded-full"
                        style={{
                          background:
                            'linear-gradient(180deg, #FBF3DF 0%, #DFC89A 45%, #A68A5B 100%)',
                          boxShadow:
                            '0 2px 3px rgba(48, 28, 38, 0.3), inset 0 1px 0 rgba(255,255,255,0.85)',
                        }}
                      />
                      {/* Right punched margin eyelet */}
                      <span
                        className="w-[7px] h-[7px] rounded-full bg-[#3A2633]/45 shrink-0"
                        style={{
                          boxShadow: 'inset 0 1px 2px rgba(24,12,20,0.55), 0 0 0 1px rgba(255,255,255,0.7)',
                        }}
                      />
                    </div>
                  ))}
                </div>
                )}

                {/* Subtle resting page-arch contour shading so open pages feel curved, never flat */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-1/2 rounded-l-[14px] z-[14] diary-page-arch-left"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-1/2 rounded-r-[14px] z-[14] diary-page-arch-right"
                />

                {/* Dynamic shadow cast across underlying spread while curving a paper leaf */}
                {roll && curvedLeaf && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[14px] z-30"
                    style={{
                      background: isNextRolling
                        ? `linear-gradient(90deg, rgba(40,22,34,0) ${Math.round(
                            Math.max(12, 46 - roll.progress * 34)
                          )}%, rgba(40,22,34,${(
                            0.28 * Math.sin(roll.progress * Math.PI)
                          ).toFixed(3)}) ${Math.round(
                            50 + (curvedLeaf.crestXRatio - 0.5) * 32
                          )}%, rgba(40,22,34,${(
                            0.14 * (1 - roll.progress)
                          ).toFixed(3)}) 100%)`
                        : `linear-gradient(270deg, rgba(40,22,34,0) ${Math.round(
                            Math.max(12, 46 - roll.progress * 34)
                          )}%, rgba(40,22,34,${(
                            0.28 * Math.sin(roll.progress * Math.PI)
                          ).toFixed(3)}) ${Math.round(
                            50 + (curvedLeaf.crestXRatio - 0.5) * 32
                          )}%, rgba(40,22,34,${(
                            0.14 * (1 - roll.progress)
                          ).toFixed(3)}) 100%)`,
                    }}
                  />
                )}

                {/* LEFT Interactive Hand-Grab Edge Zone + Lifted Curled Paper Corner */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Press and roll left page back to ${prevLabel}`}
                  data-book-hand={isPressingHand && isPrevRolling ? 'grabbing' : 'grab'}
                  onPointerEnter={() => setHoverSide('prev')}
                  onPointerLeave={() => {
                    if (!isPressingHand) setHoverSide(null);
                  }}
                  onPointerDown={(e) => handleZonePointerDown('prev', e)}
                  onPointerMove={handleZonePointerMove}
                  onPointerUp={finishPointerDrag}
                  onPointerCancel={finishPointerDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerClickRoll('prev');
                    }
                  }}
                  className="hidden md:block absolute inset-y-6 left-0 w-5 lg:w-6 z-30 touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 rounded-l-[24px]"
                  title={`Click or press & drag to roll back to ${prevLabel}`}
                >
                  <div
                    className={`absolute inset-y-0 left-0 w-full rounded-l-[24px] transition-opacity duration-200 ${
                      hoverSide === 'prev' ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(169, 134, 156, 0.14) 0%, rgba(255,255,255,0) 100%)',
                    }}
                  />
                </div>

                <button
                  type="button"
                  aria-label={`Roll back to ${prevLabel}`}
                  data-book-hand={isPressingHand && isPrevRolling ? 'grabbing' : 'grab'}
                  onMouseEnter={() => setHoverSide('prev')}
                  onMouseLeave={() => setHoverSide(null)}
                  onClick={() => triggerClickRoll('prev')}
                  className="hidden sm:flex items-end justify-start absolute bottom-0 left-0 z-30 w-14 h-14 rounded-bl-[28px] overflow-hidden group focus-visible:outline-2"
                >
                  <span
                    className={`block transition-all duration-200 origin-bottom-left ${
                      hoverSide === 'prev'
                        ? 'w-12 h-12 opacity-100 -rotate-2'
                        : 'w-8 h-8 opacity-78 group-hover:w-12 group-hover:h-12'
                    }`}
                    style={{
                      background:
                        'linear-gradient(45deg, #D9CBD5 0%, #FAF4F7 32%, #FFFFFF 48%, #EFE4EC 51%, transparent 52%)',
                      boxShadow: '3px -3px 10px rgba(56, 32, 46, 0.2)',
                    }}
                  />
                </button>

                {/* RIGHT Interactive Hand-Grab Edge Zone + Lifted Curled Paper Corner */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Press and roll right page forward to ${nextLabel}`}
                  data-book-hand={isPressingHand && isNextRolling ? 'grabbing' : 'grab'}
                  onPointerEnter={() => setHoverSide('next')}
                  onPointerLeave={() => {
                    if (!isPressingHand) setHoverSide(null);
                  }}
                  onPointerDown={(e) => handleZonePointerDown('next', e)}
                  onPointerMove={handleZonePointerMove}
                  onPointerUp={finishPointerDrag}
                  onPointerCancel={finishPointerDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerClickRoll('next');
                    }
                  }}
                  className="hidden md:block absolute inset-y-6 right-0 w-5 lg:w-6 z-30 touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 rounded-r-[24px]"
                  title={`Click or press & drag to roll forward to ${nextLabel}`}
                >
                  <div
                    className={`absolute inset-y-0 right-0 w-full rounded-r-[24px] transition-opacity duration-200 ${
                      hoverSide === 'next' ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{
                      background:
                        'linear-gradient(270deg, rgba(169, 134, 156, 0.14) 0%, rgba(255,255,255,0) 100%)',
                    }}
                  />
                </div>

                <button
                  type="button"
                  aria-label={`Roll forward to ${nextLabel}`}
                  data-book-hand={isPressingHand && isNextRolling ? 'grabbing' : 'grab'}
                  onMouseEnter={() => setHoverSide('next')}
                  onMouseLeave={() => setHoverSide(null)}
                  onClick={() => triggerClickRoll('next')}
                  className="hidden sm:flex items-end justify-end absolute bottom-0 right-0 z-30 w-14 h-14 rounded-br-[28px] overflow-hidden group focus-visible:outline-2"
                >
                  <span
                    className={`block transition-all duration-200 origin-bottom-right ${
                      hoverSide === 'next'
                        ? 'w-12 h-12 opacity-100 rotate-2'
                        : 'w-8 h-8 opacity-78 group-hover:w-12 group-hover:h-12'
                    }`}
                    style={{
                      background:
                        'linear-gradient(315deg, #D9CBD5 0%, #FAF4F7 32%, #FFFFFF 48%, #EFE4EC 51%, transparent 52%)',
                      boxShadow: '-3px -3px 10px rgba(56, 32, 46, 0.2)',
                    }}
                  />
                </button>

                {/* Silk ribbon tail draping slightly under the bottom center spine */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 w-5 h-10 z-20 rounded-b-xs shadow-sm"
                  style={{
                    backgroundColor: ribbonColor,
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                  }}
                />
              </div>

              {/* Curved 7-Strip 3D Paper Slide Layer rendered outside overflow:hidden so paper arcs freely above the book */}
              {roll && curvedLeaf && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[18px] z-40"
                  style={{
                    perspective: '2100px',
                    perspectiveOrigin: isNextRolling ? '48% 50%' : '52% 50%',
                  }}
                >
                  {/* Soft elevated ground shadow sweeping beneath the arching curved paper */}
                  <div
                    className="absolute inset-y-2 w-[48%] rounded-[14px]"
                    style={{
                      left: isNextRolling ? '50%' : '2%',
                      transformOrigin: isNextRolling ? 'left center' : 'right center',
                      transform: `rotateY(${(
                        isNextRolling
                          ? -(curvedLeaf.spineDeg * 0.92)
                          : curvedLeaf.spineDeg * 0.92
                      ).toFixed(2)}deg) translateZ(-2px)`,
                      boxShadow: `${isNextRolling ? '-' : ''}${Math.round(
                        8 + roll.curlLift * 26
                      )}px 10px ${Math.round(18 + roll.curlLift * 30)}px rgba(42, 22, 34, ${(
                        0.12 +
                        roll.curlLift * 0.22
                      ).toFixed(3)})`,
                    }}
                  />

                  <div
                    className={`absolute inset-y-0 w-1/2 ${
                      isNextRolling ? 'left-1/2' : 'left-0'
                    }`}
                    style={{
                      transformStyle: 'preserve-3d',
                    }}
                  >
                    {renderCurvedLeafChain(
                      0,
                      curvedLeaf.strips,
                      isNextRolling,
                      isNextRolling ? nextLabel : prevLabel,
                      folioLabel || plannerTitle,
                      accentColor,
                      roll.progress,
                      roll.grabYRatio
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Cute petite floating book dock */}
      <div className="bunny-dock mx-auto mt-2 flex w-fit max-w-full flex-wrap items-center justify-center gap-0.5 rounded-full bg-white/94 p-0.5 text-[9.5px] text-[#5E564E] backdrop-blur-md">
        {isClosed ? (
          <>
            <button
              type="button"
              data-book-hand="grab"
              onClick={() => setBookClosed(false)}
              className="bunny-btn inline-flex h-[22px] items-center gap-1 rounded-full px-2.5 text-[9.5px] font-medium text-white whitespace-nowrap shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              <BookOpen className="w-2.5 h-2.5" />
              Open book
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoSpin360(false);
                startSpin360(1150, -10, false);
              }}
              aria-label="Spin book 360 degrees"
              className="bunny-chip inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                isSpinningOnce
                  ? {
                      backgroundColor: isDark ? '#2E2627' : '#FAF5F7',
                      borderColor: accentColor,
                      color: isDark ? '#F3E9DF' : '#2D2430',
                    }
                  : {
                      backgroundColor: isDark ? '#221D1E' : '#FFFFFF',
                      borderColor: isDark ? '#463A39' : '#EBD6E2',
                      color: isDark ? '#C5B4A5' : '#5E564E',
                    }
              }
            >
              <RotateCw className={`w-2.5 h-2.5 ${isSpinningOnce ? 'animate-spin' : ''}`} style={{ color: accentColor }} />
              360°
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin360((prev) => !prev)}
              aria-pressed={autoSpin360}
              aria-label={autoSpin360 ? 'Pause 360 turntable spin' : 'Auto spin book 360 degrees'}
              className="bunny-chip inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                autoSpin360
                  ? {
                      backgroundColor: isDark ? '#2E2627' : '#FAF5F7',
                      borderColor: accentColor,
                      color: isDark ? '#F3E9DF' : '#2D2430',
                    }
                  : {
                      backgroundColor: isDark ? '#221D1E' : '#FFFFFF',
                      borderColor: isDark ? '#463A39' : '#EBD6E2',
                      color: isDark ? '#C5B4A5' : '#5E564E',
                    }
              }
            >
              {autoSpin360 ? (
                <Pause className="w-2.5 h-2.5" style={{ color: accentColor }} />
              ) : (
                <Play className="w-2.5 h-2.5" style={{ color: isDark ? '#C5B4A5' : '#5E564E' }} />
              )}
              <span className="hidden sm:inline">{autoSpin360 ? 'Stop' : 'Auto'}</span>
            </button>
            <button
              type="button"
              onClick={togglePaperSfx}
              aria-pressed={paperSfxEnabled}
              aria-label={paperSfxEnabled ? 'Mute paper slide sound' : 'Enable paper slide sound'}
              title={paperSfxEnabled ? 'Paper click & slide sound on' : 'Paper click & slide sound muted'}
              className="bunny-chip inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                paperSfxEnabled
                  ? { backgroundColor: '#FAF5F7', borderColor: accentColor, color: '#2D2430' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#EBD6E2', color: '#5E564E' }
              }
            >
              {paperSfxEnabled ? (
                <Volume2 className="w-2.5 h-2.5" style={{ color: accentColor }} />
              ) : (
                <VolumeX className="w-2.5 h-2.5 text-[#5E564E]" />
              )}
              <span className="hidden sm:inline">{paperSfxEnabled ? 'Sound' : 'Muted'}</span>
            </button>
            <button
              type="button"
              onClick={toggleMode}
              aria-pressed={isDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="bunny-chip inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                isDark
                  ? { backgroundColor: '#2E2627', borderColor: accentColor, color: '#F3E9DF' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#EBD6E2', color: '#5E564E' }
              }
            >
              {isDark ? (
                <Sun className="w-2.5 h-2.5" style={{ color: accentColor }} />
              ) : (
                <Moon className="w-2.5 h-2.5 text-[#5E564E]" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              data-book-hand="grab"
              onClick={() => triggerClickRoll('prev')}
              aria-label={`Roll to ${prevLabel}`}
              className="bunny-chip inline-flex size-[22px] items-center justify-center gap-1 border-[#EBD6E2] bg-white text-[9.5px] font-medium text-[#2D2430] hover:bg-[#FCF6F9] sm:w-auto sm:px-2 whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-2.5 h-2.5" />
              <span className="hidden sm:inline">{prevLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setBookClosed(true)}
              className="bunny-chip inline-flex h-[22px] items-center gap-1 border-[#EBD6E2] bg-white px-2 text-[9.5px] font-medium text-[#2D2430] hover:bg-[#FCF6F9] whitespace-nowrap shrink-0"
            >
              <Book className="w-2.5 h-2.5" style={{ color: accentColor }} />
              <span>Close</span>
            </button>

            <button
              type="button"
              onClick={() => setTilt3D((t) => !t)}
              aria-pressed={tilt3D}
              className="bunny-chip hidden lg:inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                tilt3D
                  ? { backgroundColor: '#FAF5F7', borderColor: accentColor, color: '#2D2430' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#EBD6E2', color: '#5E564E' }
              }
            >
              <Rotate3d className="w-2.5 h-2.5" style={{ color: tilt3D ? accentColor : '#5E564E' }} />
              {tilt3D ? '3D On' : 'Flat'}
            </button>

            <button
              type="button"
              onClick={togglePaperSfx}
              aria-pressed={paperSfxEnabled}
              aria-label={paperSfxEnabled ? 'Mute paper slide sound' : 'Enable paper slide sound'}
              title={paperSfxEnabled ? 'Paper click & slide sound on' : 'Paper click & slide sound muted'}
              className="bunny-chip inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                paperSfxEnabled
                  ? { backgroundColor: '#FAF5F7', borderColor: accentColor, color: '#2D2430' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#EBD6E2', color: '#5E564E' }
              }
            >
              {paperSfxEnabled ? (
                <Volume2 className="w-2.5 h-2.5" style={{ color: accentColor }} />
              ) : (
                <VolumeX className="w-2.5 h-2.5 text-[#5E564E]" />
              )}
              <span className="hidden sm:inline">{paperSfxEnabled ? 'Sound' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMode}
              aria-pressed={isDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="bunny-chip inline-flex h-[22px] items-center gap-1 px-2 text-[9.5px] font-medium whitespace-nowrap shrink-0"
              style={
                isDark
                  ? { backgroundColor: '#2E2627', borderColor: accentColor, color: '#F3E9DF' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#EBD6E2', color: '#5E564E' }
              }
            >
              {isDark ? (
                <Sun className="w-2.5 h-2.5" style={{ color: accentColor }} />
              ) : (
                <Moon className="w-2.5 h-2.5 text-[#5E564E]" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              data-book-hand="grab"
              onClick={() => triggerClickRoll('next')}
              aria-label={`Roll to ${nextLabel}`}
              className="bunny-chip inline-flex size-[22px] items-center justify-center gap-1 border-[#EBD6E2] bg-white text-[9.5px] font-medium text-[#2D2430] hover:bg-[#FCF6F9] sm:w-auto sm:px-2 whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">{nextLabel}</span>
              <ChevronRight className="w-2.5 h-2.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
