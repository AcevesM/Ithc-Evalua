'use client';

import { motion } from 'framer-motion';
import { memo } from 'react';
import type { Professor, Stats } from '@/lib/types';
import { IconArrow, IconBookmark } from './icons';
import { ProfessorAvatar } from './ProfessorAvatar';
import { CountUp, MetricBar, TagChip, Waveform } from './ui/Telemetry';

// memo: toggling one bookmark or typing in the search box no longer re-renders every card.
export const ProfessorCard = memo(function ProfessorCard({
  prof,
  stats,
  subjectCount,
  saved,
  onToggleSave,
  onOpen,
  index,
}: {
  prof: Professor;
  stats: Stats | null;
  subjectCount: number;
  saved: boolean;
  onToggleSave: (id: number) => void;
  onOpen: (id: number) => void;
  index: number;
}) {
  const hasData = !!stats && stats.review_count > 0;
  const overall = hasData ? stats!.overall : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1], delay: Math.min(index, 8) * 0.025 }}
      className="group relative flex flex-col overflow-hidden border border-ink-800 bg-black/70 transition-[border-color,transform] duration-200 hover:-translate-y-1 hover:border-white"
    >
      <div className="scan-sweep" aria-hidden />

      <div className="flex items-center justify-between border-b border-ink-900 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-ink-500">
        <span>PRF-{String(prof.id).padStart(4, '0')}</span>
        <span className="truncate pl-3">{prof.department ?? '—'}</span>
      </div>

      <button onClick={() => onOpen(prof.id)} className="flex flex-1 flex-col p-4 text-left" aria-label={`Abrir expediente de ${prof.full_name}`}>
        <div className="flex items-center gap-3 pr-9">
          <ProfessorAvatar prof={prof} />
          <div className="min-w-0">
            <h3 className="text-lg font-semibold leading-tight">{prof.full_name}</h3>
            <p className="mt-1 font-mono text-[11px] text-ink-500">
              {subjectCount} {subjectCount === 1 ? 'materia' : 'materias'} · {stats?.review_count ?? 0} reseñas
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-1">
              <CountUp value={overall} className="text-5xl font-bold leading-none tracking-tighter" />
              <span className="font-mono text-xs text-ink-500">/5</span>
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-500">
              {hasData ? `${stats!.recommend_pct ?? 0}% lo recomienda` : 'Sin datos aún'}
            </div>
          </div>
          {/* bars only animate while hovering the card (saves hundreds of running animations) */}
          <Waveform seed={prof.id} intensity={overall == null ? null : overall / 5} bars={16} className="wave-hover h-12 w-24" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          <MetricBar compact label="Claridad" value={hasData ? stats!.clarity : null} />
          <MetricBar compact hatched label="Carga" value={hasData ? stats!.workload : null} />
        </div>

        <div className="mt-4 flex min-h-[22px] flex-wrap gap-1.5">
          {hasData ? (
            stats!.top_tags.slice(0, 3).map((t) => <TagChip key={t}>{t}</TagChip>)
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">
              → Sé el primero en evaluar<span className="blink">_</span>
            </span>
          )}
        </div>

        <span className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-300 transition group-hover:text-white">
          Abrir expediente <IconArrow className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </span>
      </button>

      <motion.button
        whileTap={{ scale: 0.85 }}
        onClick={() => onToggleSave(prof.id)}
        aria-pressed={saved}
        aria-label={saved ? 'Quitar de guardados' : 'Guardar profesor'}
        className={`absolute right-3 top-10 grid h-8 w-8 place-items-center border transition ${
          saved ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-white hover:text-white'
        }`}
      >
        <IconBookmark className="h-4 w-4" filled={saved} />
      </motion.button>
    </motion.article>
  );
});
