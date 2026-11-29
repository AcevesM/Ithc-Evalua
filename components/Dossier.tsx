'use client';

import { motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CRITERIA } from '@/lib/constants';
import { getSupabase } from '@/lib/supabase/client';
import type { Catalog, ReviewFeedItem, Stats } from '@/lib/types';
import { friendlyError } from '@/lib/validation';
import { IconBookmark, IconClose, IconPlus } from './icons';
import { useAuth } from './providers/AuthProvider';
import { useToast } from './providers/ToastProvider';
import { PhotoUpload } from './PhotoUpload';
import { ProfessorAvatar } from './ProfessorAvatar';
import { ReviewCard } from './ReviewCard';
import { MetricBar, ScoreGauge, TagChip, Waveform } from './ui/Telemetry';

export function Dossier({
  professorId,
  catalog,
  saved,
  onToggleSave,
  onClose,
  onEvaluate,
  onRequireAuth,
}: {
  professorId: number;
  catalog: Catalog;
  saved: boolean;
  onToggleSave: () => void;
  onClose: () => void;
  onEvaluate: (professorId: number, subjectId: number | null) => void;
  onRequireAuth: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const prof = catalog.professorsById.get(professorId);
  const subjectIds = catalog.subjectsByProf.get(professorId) ?? [];

  const [subjectFilter, setSubjectFilter] = useState<number | null>(null);
  const [order, setOrder] = useState<'recent' | 'helpful'>('recent');
  const [reviews, setReviews] = useState<ReviewFeedItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()
      .from('review_feed')
      .select('*')
      .eq('professor_id', professorId)
      .order('created_at', { ascending: false })
      .limit(300);
    if (error) setError(error.message);
    else setReviews((data ?? []) as ReviewFeedItem[]);
  }, [professorId]);

  useEffect(() => {
    setReviews(null);
    setSubjectFilter(null);
    load();
  }, [load, user?.id]);

  const stats: Stats | null =
    subjectFilter != null ? catalog.subjectStats.get(`${professorId}:${subjectFilter}`) ?? null : catalog.stats.get(professorId) ?? null;
  const has = !!stats && stats.review_count > 0;

  const visible = useMemo(() => {
    let list = (reviews ?? []).filter((r) => subjectFilter == null || r.subject_id === subjectFilter);
    if (order === 'helpful') list = [...list].sort((a, b) => b.helpful_count - a.helpful_count);
    return list;
  }, [reviews, subjectFilter, order]);

  const vote = async (r: ReviewFeedItem) => {
    if (!user) return onRequireAuth();
    const sb = getSupabase();
    const optimistic = (on: boolean) =>
      setReviews((list) =>
        (list ?? []).map((x) => (x.id === r.id ? { ...x, voted_by_me: on, helpful_count: x.helpful_count + (on ? 1 : -1) } : x)),
      );
    optimistic(!r.voted_by_me);
    const { error } = r.voted_by_me
      ? await sb.from('review_votes').delete().eq('review_id', r.id).eq('user_id', user.id)
      : await sb.from('review_votes').insert({ review_id: r.id, user_id: user.id });
    if (error) {
      optimistic(r.voted_by_me);
      toast(friendlyError(error), 'error');
    }
  };

  const report = async (r: ReviewFeedItem, reason: string, details: string) => {
    if (!user) {
      onRequireAuth();
      return false;
    }
    const { error } = await getSupabase()
      .from('review_reports')
      .insert({ review_id: r.id, reporter_id: user.id, reason, details: details || null });
    if (error) {
      toast(error.code === '23505' ? 'Ya habías reportado esta reseña.' : friendlyError(error), 'error');
      return error.code === '23505';
    }
    toast('Reporte enviado. Gracias por mantener la comunidad limpia.', 'ok');
    return true;
  };

  if (!prof) return null;

  return (
    <div className="pb-16">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-800 bg-black/90 px-5 py-3 backdrop-blur sm:px-8">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">
          Expediente · PRF-{String(prof.id).padStart(4, '0')}
        </span>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onToggleSave}
            aria-pressed={saved}
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition ${
              saved ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-white hover:text-white'
            }`}
          >
            <IconBookmark className="h-3.5 w-3.5" filled={saved} /> {saved ? 'Guardado' : 'Guardar'}
          </motion.button>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center border border-ink-800 transition hover:border-white" aria-label="Cerrar">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="px-5 pt-8 sm:px-8">
        <div className="flex items-start gap-5">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 20 }}>
            <ProfessorAvatar prof={prof} size="lg" />
          </motion.div>
          <div className="min-w-0 flex-1">
            <motion.p
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="font-mono text-[11px] uppercase tracking-widest text-ink-500"
            >
              {prof.department ?? 'Departamento sin registrar'}
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              className="mt-2 text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
            >
              {prof.full_name}
            </motion.h2>
            <div className="mt-3">
              <PhotoUpload prof={prof} onRequireAuth={onRequireAuth} />
            </div>
          </div>
        </div>

        {/* Subject filter */}
        <div className="mt-5 flex flex-wrap gap-1.5">
          <SubjectChip active={subjectFilter == null} onClick={() => setSubjectFilter(null)}>
            Todas ({catalog.stats.get(professorId)?.review_count ?? 0})
          </SubjectChip>
          {subjectIds.map((sid) => {
            const s = catalog.subjectsById.get(sid);
            const n = catalog.subjectStats.get(`${professorId}:${sid}`)?.review_count ?? 0;
            return s ? (
              <SubjectChip key={sid} active={subjectFilter === sid} onClick={() => setSubjectFilter(sid)}>
                {s.name} ({n})
              </SubjectChip>
            ) : null;
          })}
        </div>

        {/* Score block */}
        <div className="mt-8 grid gap-8 border border-ink-800 bg-ink-950/60 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
          <div className="flex flex-col items-center gap-3">
            <ScoreGauge key={`${professorId}-${subjectFilter}`} value={has ? stats!.overall : null} />
            <Waveform seed={professorId + (subjectFilter ?? 0)} intensity={has ? (stats!.overall ?? 0) / 5 : null} bars={28} className="h-8 w-40" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">{stats?.review_count ?? 0} reseñas</span>
          </div>
          <div className="space-y-4" key={`bars-${subjectFilter}`}>
            {CRITERIA.map((c, i) => (
              <MetricBar
                key={c.key}
                label={c.label}
                hint={c.inverted ? '(más = más pesada)' : undefined}
                value={has ? (stats![c.key] as number | null) : null}
                hatched={c.inverted}
                delay={0.08 * i}
              />
            ))}
            <MetricBar
              label="Lo recomendaría"
              value={has ? stats!.recommend_pct : null}
              max={100}
              display={has ? `${stats!.recommend_pct ?? 0}%` : '—'}
              delay={0.4}
            />
            {has && stats!.top_tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {stats!.top_tags.map((t, i) => (
                  <TagChip key={t} inverted={i === 0}>
                    {t}
                  </TagChip>
                ))}
              </div>
            )}
          </div>
        </div>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onEvaluate(professorId, subjectFilter)}
          className="mt-6 flex w-full items-center justify-center gap-2 border border-white bg-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-black hover:text-white"
        >
          <IconPlus className="h-4 w-4" /> Evaluar a este profesor
        </motion.button>

        {/* Reviews */}
        <div className="mt-10 flex items-center justify-between">
          <h3 className="font-mono text-xs uppercase tracking-widest text-ink-300">Reseñas · {visible.length}</h3>
          <div className="flex border border-ink-800">
            {(['recent', 'helpful'] as const).map((o) => (
              <button
                key={o}
                onClick={() => setOrder(o)}
                className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition ${
                  order === o ? 'bg-white text-black' : 'text-ink-500 hover:text-white'
                }`}
              >
                {o === 'recent' ? 'Recientes' : 'Más útiles'}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-4 border border-white p-3 text-sm">{error}</p>}

        {reviews == null && !error ? (
          <ul className="mt-4 space-y-3" aria-busy>
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-40 animate-pulse border border-ink-900 bg-ink-950" />
            ))}
          </ul>
        ) : visible.length === 0 ? (
          <p className="mt-4 border border-dashed border-ink-800 p-8 text-center text-sm text-ink-300">
            Todavía no hay reseñas {subjectFilter != null ? 'para esta materia' : ''}. ¡Sé el primero!
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {visible.map((r, i) => (
              <ReviewCard
                key={r.id}
                review={r}
                index={i}
                onVote={() => vote(r)}
                onReport={(reason, details) => report(r, reason, details)}
                onEdit={() => onEvaluate(professorId, r.subject_id)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function SubjectChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      aria-pressed={active}
      className={`border px-2.5 py-1 text-xs transition ${
        active ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-ink-500 hover:text-white'
      }`}
    >
      {children}
    </motion.button>
  );
}
