import React, { useEffect, useRef, useState } from 'react';

export type ThumbstickSizePreset = 'standard' | 'large' | 'xl';

interface TouchJoystickProps {
  mode?: 'move' | 'look';
  onMove?: (dx: number, dz: number, isSprinting: boolean) => void;
  onLookVelocity?: (vx: number, vy: number) => void;
  compact?: boolean;
  smallPhone?: boolean;
  tablet?: boolean;
  sizePreset?: ThumbstickSizePreset;
}

const SPRINT_THRESHOLD = 0.8;

export const TouchJoystick: React.FC<TouchJoystickProps> = ({
  mode = 'move',
  onMove,
  onLookVelocity,
  compact = false,
  smallPhone = false,
  tablet = false,
  sizePreset = 'large',
}) => {
  // Generous ergonomic thumbstick diameters (116px–152px) so thumbs never slip off
  const baseRadius = compact
    ? 56 // 112px in short landscape phones
    : smallPhone
      ? 58 // 116px on small portrait phones
      : tablet
        ? 70 // 140px on tablets
        : 64; // 128px on standard phones

  const presetDelta = sizePreset === 'xl' ? 8 : sizePreset === 'standard' ? -8 : 0;
  const outerRadius = Math.max(48, Math.min(78, baseRadius + presetDelta));
  const maxOffset = Math.round(outerRadius * 0.68);
  const knobSize = Math.round(outerRadius * 0.74);

  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  const onLookRef = useRef(onLookVelocity);
  onMoveRef.current = onMove;
  onLookRef.current = onLookVelocity;

  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [sprinting, setSprinting] = useState(false);

  const emitNeutral = () => {
    if (mode === 'look') {
      onLookRef.current?.(0, 0);
    } else {
      onMoveRef.current?.(0, 0, false);
    }
  };

  useEffect(() => {
    return () => {
      emitNeutral();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const updateVector = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const rawDist = Math.hypot(dx, dy);

    if (rawDist > maxOffset) {
      dx = (dx / rawDist) * maxOffset;
      dy = (dy / rawDist) * maxOffset;
    }

    setKnob({ x: dx, y: dy });

    const deadzonePx = Math.max(6, outerRadius * 0.11);
    if (rawDist < deadzonePx) {
      if (sprinting) setSprinting(false);
      emitNeutral();
      return;
    }

    // Smooth remapped magnitude [0..1] after deadzone so small movements feel buttery
    const clampedDist = Math.min(rawDist, maxOffset);
    const mag = Math.max(0, Math.min(1, (clampedDist - deadzonePx) / Math.max(1, maxOffset - deadzonePx)));
    const dirX = dx / Math.max(0.001, clampedDist);
    const dirY = dy / Math.max(0.001, clampedDist);
    const normX = Math.max(-1, Math.min(1, dirX * mag));
    const normY = Math.max(-1, Math.min(1, dirY * mag));

    if (mode === 'look') {
      onLookRef.current?.(normX, normY);
    } else {
      // Auto-sprint engages smoothly past 80% full push on the movement thumbstick
      const nextSprint = mag >= SPRINT_THRESHOLD;
      if (nextSprint !== sprinting) setSprinting(nextSprint);
      onMoveRef.current?.(normX, normY, nextSprint);
    }
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setSprinting(false);
    setKnob({ x: 0, y: 0 });
    emitNeutral();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported
    }
    setActive(true);
    updateVector(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateVector(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    reset();
  };

  const isLook = mode === 'look';

  return (
    <div
      className="pointer-events-auto relative select-none"
      style={{
        width: outerRadius * 2,
        height: outerRadius * 2,
      }}
    >
      {/* Forgiving invisible outer touch halo (+14px) so slightly off-center thumb landings still capture */}
      <div
        ref={padRef}
        role="slider"
        aria-label={isLook ? 'Camera look thumbstick' : 'Movement thumbstick'}
        aria-valuetext={
          !active ? 'Idle' : isLook ? 'Looking' : sprinting ? 'Sprinting' : 'Walking'
        }
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        style={{
          touchAction: 'none',
        }}
        className="absolute -inset-3 flex items-center justify-center rounded-full cursor-pointer"
      >
        {/* Visible fixed thumbstick housing (solid translucent surface — zero backdrop-filter over WebGL) */}
        <div
          style={{
            width: outerRadius * 2,
            height: outerRadius * 2,
          }}
          className={`pointer-events-none relative flex items-center justify-center rounded-full border-2 transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.52)] ${
            sprinting
              ? 'border-[#f59e0b] bg-[#1a1308]/78 shadow-[0_0_22px_rgba(245,158,11,0.35)]'
              : active
                ? isLook
                  ? 'border-[#38bdf8] bg-[#0a1322]/78'
                  : 'border-[#22d3ee] bg-[#0a1322]/78'
                : 'border-white/24 bg-[#0a0f18]/52'
          }`}
        >
          {/* Auto-sprint threshold ring (Move mode) OR fine-aim guide ring (Look mode) */}
          <div
            aria-hidden="true"
            style={{
              inset: Math.round(outerRadius * 0.16),
            }}
            className={`pointer-events-none absolute rounded-full border border-dashed transition-colors ${
              sprinting
                ? 'border-[#fbbf24]/70'
                : active
                  ? isLook
                    ? 'border-[#38bdf8]/45'
                    : 'border-[#22d3ee]/45'
                  : 'border-white/15'
            }`}
          />

          {/* Subtle cardinal indicators */}
          {isLook ? (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 h-2 w-[2px] bg-white/35"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-2 w-[2px] bg-white/35"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 w-2 h-[2px] bg-white/35"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 w-2 h-[2px] bg-white/35"
              />
            </>
          ) : (
            <>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1.5 font-mono text-[9px] leading-none ${
                  sprinting ? 'text-[#fbbf24]' : 'text-white/40'
                }`}
              >
                ▲
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 font-mono text-[9px] leading-none text-white/40"
              >
                ▼
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 font-mono text-[9px] leading-none text-white/40"
              >
                ◀
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 font-mono text-[9px] leading-none text-white/40"
              >
                ▶
              </span>
            </>
          )}

          {/* Crisp auto-sprint readout at top rim when engaged */}
          {!isLook && sprinting && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 font-mono text-[9px] font-bold tracking-wider uppercase text-[#fbbf24] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
            >
              SPRINT
            </span>
          )}

          {/* Tactile thumb knob */}
          <div
            aria-hidden="true"
            style={{
              width: knobSize,
              height: knobSize,
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
            className={`pointer-events-none rounded-full border-2 flex items-center justify-center shadow-lg transition-colors ${
              sprinting
                ? 'border-[#fef3c7] bg-[#f59e0b] shadow-[0_0_18px_rgba(245,158,11,0.6)]'
                : active
                  ? isLook
                    ? 'border-white bg-[#38bdf8] shadow-[0_0_16px_rgba(56,189,248,0.55)]'
                    : 'border-white bg-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                  : 'border-white/45 bg-[#1e293b]/88'
            }`}
          >
            <span
              className={`font-mono text-[8px] font-bold uppercase tracking-wider ${
                active ? 'text-[#07111a]' : 'text-white/60'
              }`}
            >
              {isLook ? 'LOOK' : sprinting ? 'RUN' : 'MOVE'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
