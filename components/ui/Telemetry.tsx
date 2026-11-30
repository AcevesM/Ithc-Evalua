'use client';

import { animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef } from 'react';

/* ---------- CountUp: numbers that roll into place ---------- */
export function CountUp({
  value,
  decimals = 1,
  className,
  suffix = '',
}: {
  value: number | null;
  decimals?: number;
  className?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (value == null) {
      node.textContent = '—';
      return;
    }
    if (reduce) {
      node.textContent = value.toFixed(decimals) + suffix;
      return;
    }
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = v.toFixed(decimals) + suffix;
      },
    });
    return () => controls.stop();
  }, [value, decimals, reduce, suffix]);

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ''}`}>
      {value == null ? '—' : (0).toFixed(decimals) + suffix}
    </span>
  );
}

/* ---------- MetricBar: spring-filled bar with 5-step tick grid ---------- */
export function MetricBar({
  label,
  value,
  max = 5,
  display,
  hatched,
  hint,
  delay = 0,
  compact,
}: {
  label: string;
  value: number | null;
  max?: number;
  display?: string;
  hatched?: boolean;
  hint?: string;
  delay?: number;
  compact?: boolean;
}) {
  const pct = value == null ? 0 : Math.max(0, Math.min(1, value / max)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 font-mono text-[10px] uppercase tracking-widest text-ink-300">
        <span className="truncate">
          {label}
          {hint && <span className="ml-2 normal-case tracking-normal text-ink-500">{hint}</span>}
        </span>
        <span className="shrink-0 text-xs text-white">{display ?? (value == null ? '—' : value.toFixed(1))}</span>
      </div>
      <div className={`relative mt-1.5 overflow-hidden border border-ink-800 bg-ink-950 ${compact ? 'h-1.5' : 'h-2.5'}`}>
        <motion.div
          className={`h-full ${hatched ? 'bar-hatch' : 'bg-white'}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 90, damping: 18, delay }}
        />
        <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} className={i < 4 ? 'border-r border-black/70' : ''} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Waveform: seeded "telemetry" bars, intensity driven by score ---------- */
export function Waveform({
  seed,
  intensity,
  bars = 22,
  className = 'h-8',
}: {
  seed: number;
  intensity: number | null;
  bars?: number;
  className?: string;
}) {
  const heights = useMemo(() => {
    let x = (seed * 9301 + 49297) % 233280;
    const k = intensity == null ? 0 : intensity;
    return Array.from({ length: bars }, () => {
      x = (x * 9301 + 49297) % 233280;
      const r = x / 233280;
      return 0.12 + r * (0.25 + 0.63 * k);
    });
  }, [seed, bars, intensity]);

  if (intensity == null) {
    return (
      <div className={`flex items-center ${className}`} aria-hidden>
        <div className="h-px w-full bg-ink-500" />
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-[2px] ${className}`} aria-hidden>
      {heights.map((h, i) => (
        <span
          key={i}
          className="wave-bar block w-[3px] bg-white"
          style={{
            height: `${Math.round(h * 100)}%`,
            animationDelay: `${(i % 7) * 110}ms`,
            animationDuration: `${800 + ((i * 137) % 600)}ms`,
            opacity: 0.45 + h * 0.55,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- PulseDot: live indicator ---------- */
export function PulseDot({ className = '' }: { className?: string }) {
  return (
    <span className={`relative inline-flex h-2 w-2 ${className}`} aria-hidden>
      <span className="ping-slow absolute inline-flex h-full w-full rounded-full bg-white opacity-60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
    </span>
  );
}

/* ---------- ScoreGauge: animated radial dial ---------- */
export function ScoreGauge({ value, size = 168 }: { value: number | null; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = value == null ? 0 : Math.max(0, Math.min(1, value / 5));
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} className="block">
        {Array.from({ length: 60 }).map((_, i) => {
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const major = i % 12 === 0;
          const r1 = major ? 58 : 59;
          const r2 = 61;
          return (
            <line
              key={i}
              x1={60 + Math.cos(a) * r1}
              y1={60 + Math.sin(a) * r1}
              x2={60 + Math.cos(a) * r2}
              y2={60 + Math.sin(a) * r2}
              className={major ? 'stroke-ink-300' : 'stroke-ink-800'}
              strokeWidth={major ? 1 : 0.6}
            />
          );
        })}
        <circle cx="60" cy="60" r={r} fill="none" className="stroke-ink-800" strokeWidth="1" />
        <g transform="rotate(-90 60 60)">
          <motion.circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            className="stroke-white"
            strokeWidth="5"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - pct) }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          />
        </g>
        <circle cx="60" cy="60" r="42" fill="none" className="stroke-ink-900" strokeWidth="1" strokeDasharray="2 3" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <CountUp value={value} decimals={1} className="text-4xl font-bold leading-none tracking-tight" />
        <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-500">/ 5.0 global</span>
      </div>
    </div>
  );
}

/* ---------- Small B&W tag chip ---------- */
export function TagChip({ children, inverted }: { children: React.ReactNode; inverted?: boolean }) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
        inverted ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300'
      }`}
    >
      {children}
    </span>
  );
}
