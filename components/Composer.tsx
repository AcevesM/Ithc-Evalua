'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CLIENT_COOLDOWN_MS,
  COMMENT_MAX,
  COMMENT_MIN,
  COOLDOWN_STORAGE_KEY,
  CRITERIA,
  MAX_TAGS,
  SEMESTERS,
  TAGS,
} from '@/lib/constants';
import { getSupabase } from '@/lib/supabase/client';
import type { Catalog, ComposeSeed, CriterionKey } from '@/lib/types';
import { candidateProfessors } from '@/lib/match';
import { abuseReason, friendlyError } from '@/lib/validation';
import { IconCheck, IconLock, IconPlus } from './icons';
import { useAuth } from './providers/AuthProvider';
import { useToast } from './providers/ToastProvider';
import { ProposePanel } from './ProposePanel';

type Scores = Record<CriterionKey, number>;
const EMPTY_SCORES: Scores = { clarity: 0, workload: 0, vibe: 0, punctuality: 0 };

type ExistingRow = {
  id: number;
  clarity: number;
  workload: number;
  vibe: number;
  punctuality: number;
  would_recommend: boolean;
  tags: string[];
  semester_taken: string;
  comment: string;
};

function readCooldown(): number {
  try {
    return Number(window.localStorage.getItem(COOLDOWN_STORAGE_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}
function writeCooldown() {
  try {
    window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
  } catch {
    /* storage unavailable — the DB cooldown still applies */
  }
}

function Step({ n, label, done, children }: { n: string; label: string; done: boolean; children: React.ReactNode }) {
  return (
    <section className="relative border-l border-ink-800 pb-10 pl-8 last:pb-0">
      <motion.span
        animate={{ scale: done ? [1, 1.15, 1] : 1 }}
        transition={{ duration: 0.25 }}
        className={`absolute -left-[15px] top-0 grid h-[30px] w-[30px] place-items-center border border-white font-mono text-[11px] transition-colors duration-200 ${
          done ? 'bg-white text-black' : 'bg-black text-white'
        }`}
      >
        {done ? <IconCheck className="h-3.5 w-3.5" /> : n}
      </motion.span>
      <h3 className="pt-1 font-mono text-xs uppercase tracking-widest text-ink-300">{label}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ScaleInput({
  name,
  value,
  onChange,
  low,
  high,
  hatched,
}: {
  name: string;
  value: number;
  onChange: (v: number) => void;
  low: string;
  high: string;
  hatched?: boolean;
}) {
  return (
    <div>
      <div role="radiogroup" aria-label={name} className="grid grid-cols-5 border border-ink-800">
        {[1, 2, 3, 4, 5].map((v) => {
          const active = value === v;
          const filled = value >= v;
          return (
            <motion.button
              key={v}
              type="button"
              role="radio"
              aria-checked={active}
              whileTap={{ scale: 0.92 }}
              onClick={() => onChange(v)}
              className={`relative h-11 border-r border-ink-800 font-mono text-sm last:border-r-0 transition-colors ${
                active ? 'text-black' : filled ? 'text-white' : 'text-ink-500 hover:text-white'
              }`}
            >
              {filled && !active && <span className={`absolute inset-x-0 bottom-0 h-1 ${hatched ? 'bar-hatch' : 'bg-white/70'}`} />}
              {active && (
                <motion.span
                  layoutId={`scale-${name}`}
                  className="absolute inset-0 bg-white"
                  transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                />
              )}
              <span className="relative">{v}</span>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-widest text-ink-500">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

export function Composer({
  catalog,
  seed,
  onSubmitted,
}: {
  catalog: Catalog;
  seed: ComposeSeed | null;
  onSubmitted: (professorId: number) => void;
}) {
  const { user } = useAuth();
  const toast = useToast();

  const [majorId, setMajorId] = useState<number | null>(null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [professorId, setProfessorId] = useState<number | null>(null);
  const [scores, setScores] = useState<Scores>(EMPTY_SCORES);
  const [recommend, setRecommend] = useState<boolean | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [semester, setSemester] = useState('');
  const [comment, setComment] = useState('');
  const [existingId, setExistingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposeOpen, setProposeOpen] = useState(false);
  const wasEditing = useRef(false);

  const resetForm = () => {
    setScores(EMPTY_SCORES);
    setRecommend(null);
    setTags([]);
    setSemester('');
    setComment('');
  };

  // ----- Apply a seed coming from the dossier / account view -----
  useEffect(() => {
    if (!seed) return;
    let m = seed.majorId ?? null;
    if (m == null && seed.subjectId != null) m = catalog.majorsBySubject.get(seed.subjectId)?.[0] ?? null;
    if (m == null && seed.professorId != null) {
      const firstSubject = catalog.subjectsByProf.get(seed.professorId)?.[0];
      if (firstSubject != null) m = catalog.majorsBySubject.get(firstSubject)?.[0] ?? null;
    }
    setMajorId(m);
    setSubjectId(seed.subjectId ?? null);
    setProfessorId(seed.professorId ?? null);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.nonce]);

  // ----- Cascading options -----
  // Every subject of the major is selectable — students build the professor ↔ subject map.
  const subjectOptions = useMemo(() => (majorId != null ? catalog.subjectsByMajor.get(majorId) ?? [] : []), [catalog, majorId]);

  // Any professor can be chosen; the most likely ones are listed first.
  const professorGroups = useMemo(() => {
    if (majorId == null) return [];
    const { linked, related } = candidateProfessors(catalog, majorId, subjectId);
    const used = new Set([...linked, ...related]);
    const toProfs = (ids: number[]) =>
      ids
        .map((id) => catalog.professorsById.get(id))
        .filter((p): p is NonNullable<typeof p> => !!p)
        .sort((a, b) => a.full_name.localeCompare(b.full_name, 'es'));
    const groups: [string, ReturnType<typeof toProfs>][] = [
      [subjectId != null ? 'Ya evaluados en esta materia' : 'Ya evaluados en esta carrera', toProfs(linked)],
      ['Del departamento afín', toProfs(related)],
      ['Todos los demás', toProfs(catalog.professors.map((p) => p.id).filter((id) => !used.has(id)))],
    ];
    return groups.filter(([, list]) => list.length > 0);
  }, [catalog, majorId, subjectId]);

  const isNewLink =
    professorId != null && subjectId != null && !(catalog.subjectsByProf.get(professorId) ?? []).includes(subjectId);

  // Auto-pick the subject when the chosen professor is linked to exactly one subject of this major.
  useEffect(() => {
    if (professorId == null || subjectId != null) return;
    const linked = new Set(catalog.subjectsByProf.get(professorId) ?? []);
    const hits = subjectOptions.filter((o) => linked.has(o.subject.id));
    if (hits.length === 1) setSubjectId(hits[0].subject.id);
  }, [catalog, professorId, subjectId, subjectOptions]);

  // ----- Detect an existing review → edit mode -----
  const userId = user?.id ?? null;
  useEffect(() => {
    setExistingId(null);
    if (!userId || professorId == null || subjectId == null) {
      if (wasEditing.current) resetForm();
      wasEditing.current = false;
      return;
    }
    let cancelled = false;
    getSupabase()
      .from('reviews')
      .select('id, clarity, workload, vibe, punctuality, would_recommend, tags, semester_taken, comment')
      .eq('user_id', userId)
      .eq('professor_id', professorId)
      .eq('subject_id', subjectId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        const row = data as ExistingRow | null;
        if (row) {
          setExistingId(row.id);
          setScores({ clarity: row.clarity, workload: row.workload, vibe: row.vibe, punctuality: row.punctuality });
          setRecommend(row.would_recommend);
          setTags(row.tags ?? []);
          setSemester(row.semester_taken);
          setComment(row.comment);
          wasEditing.current = true;
        } else if (wasEditing.current) {
          resetForm();
          wasEditing.current = false;
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId, professorId, subjectId]);

  // ----- Validation (mirrors DB constraints) -----
  const trimmed = comment.trim();
  const abuse = abuseReason(comment);
  const checks = [
    { ok: majorId != null && subjectId != null && professorId != null, label: 'Carrera, materia y profesor' },
    { ok: Object.values(scores).every((v) => v >= 1), label: 'Los 4 criterios calificados' },
    { ok: recommend != null, label: '¿Lo recomiendas?' },
    { ok: !!semester, label: 'Semestre cursado' },
    { ok: trimmed.length >= COMMENT_MIN && trimmed.length <= COMMENT_MAX, label: `Comentario de ${COMMENT_MIN}–${COMMENT_MAX} caracteres` },
    { ok: trimmed.length > 0 && !abuse, label: abuse ?? 'Sin lenguaje ofensivo, enlaces ni spam' },
  ];
  const ready = checks.every((c) => c.ok);
  const progress = checks.filter((c) => c.ok).length / checks.length;

  const toggleTag = (t: string) =>
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : prev.length >= MAX_TAGS ? prev : [...prev, t]));

  const submit = async () => {
    setError(null);
    if (!user) return;
    if (!ready || professorId == null || subjectId == null || recommend == null) return;
    if (!existingId) {
      const wait = CLIENT_COOLDOWN_MS - (Date.now() - readCooldown());
      if (wait > 0) {
        setError(`Espera ${Math.ceil(wait / 1000)} s antes de publicar otra reseña.`);
        return;
      }
    }
    setSubmitting(true);
    const sb = getSupabase();
    const payload = {
      clarity: scores.clarity,
      workload: scores.workload,
      vibe: scores.vibe,
      punctuality: scores.punctuality,
      would_recommend: recommend,
      tags,
      semester_taken: semester,
      comment: trimmed,
    };
    const { error: err } = existingId
      ? await sb.from('reviews').update(payload).eq('id', existingId).select('id').single()
      : await sb
          .from('reviews')
          .insert({ ...payload, user_id: user.id, professor_id: professorId, subject_id: subjectId })
          .select('id')
          .single();
    setSubmitting(false);
    if (err) {
      setError(friendlyError(err));
      return;
    }
    if (!existingId) writeCooldown();
    toast(existingId ? 'Reseña actualizada.' : 'Reseña publicada. ¡Gracias por aportar!', 'ok');
    wasEditing.current = false;
    resetForm();
    setExistingId(null);
    onSubmitted(professorId);
  };

  const major = majorId != null ? catalog.majorsById.get(majorId) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-mono text-[11px] uppercase tracking-widest text-ink-500">
            Composer · {existingId ? 'Editando tu reseña' : 'Nueva evaluación'}
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl"
          >
            {existingId ? 'Actualiza tu evaluación' : 'Evalúa a tu profesor'}
          </motion.h2>
          <p className="mt-3 max-w-xl text-ink-300">
            Una reseña por cuenta, profesor y materia. Sé específico y respetuoso: describe la clase, no a la persona.
          </p>

          {!user && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 flex flex-wrap items-center gap-4 border border-white p-4"
            >
              <IconLock className="h-5 w-5" />
              <p className="flex-1 text-sm">Para publicar necesitas una cuenta verificada. Puedes explorar el formulario sin iniciar sesión.</p>
              <Link href="/login" className="border border-white bg-white px-4 py-2 font-mono text-xs uppercase tracking-widest text-black transition hover:bg-black hover:text-white">
                Iniciar sesión
              </Link>
            </motion.div>
          )}

          <div className="mt-10 pl-[15px]">
            <Step n="01" label="Carrera" done={majorId != null}>
              <select
                value={majorId ?? ''}
                onChange={(e) => {
                  setMajorId(e.target.value ? Number(e.target.value) : null);
                  setSubjectId(null);
                  setProfessorId(null);
                }}
                className="select-bw w-full border border-ink-800 px-3 py-3 text-sm focus:border-white"
                aria-label="Carrera"
              >
                <option value="">Selecciona tu carrera…</option>
                {catalog.majors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} — {m.name}
                  </option>
                ))}
              </select>
            </Step>

            <Step n="02" label="Materia y profesor" done={subjectId != null && professorId != null}>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={subjectId ?? ''}
                  disabled={majorId == null}
                  onChange={(e) => setSubjectId(e.target.value ? Number(e.target.value) : null)}
                  className="select-bw w-full border border-ink-800 px-3 py-3 text-sm focus:border-white"
                  aria-label="Materia"
                >
                  <option value="">{majorId == null ? 'Primero elige carrera' : 'Materia…'}</option>
                  {subjectOptions.map(({ subject, semester: sem }) => (
                    <option key={subject.id} value={subject.id}>
                      {sem ? `S${sem} · ` : ''}
                      {subject.name}
                    </option>
                  ))}
                </select>
                <select
                  value={professorId ?? ''}
                  disabled={majorId == null}
                  onChange={(e) => setProfessorId(e.target.value ? Number(e.target.value) : null)}
                  className="select-bw w-full border border-ink-800 px-3 py-3 text-sm focus:border-white"
                  aria-label="Profesor"
                >
                  <option value="">{majorId == null ? 'Primero elige carrera' : 'Profesor…'}</option>
                  {professorGroups.map(([label, list]) => (
                    <optgroup key={label} label={label}>
                      {list.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <AnimatePresence>
                {isNewLink && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 border-l-2 border-white pl-3 text-xs leading-relaxed text-ink-300"
                  >
                    Nadie ha evaluado aún a este profesor en esta materia. Al publicar, quedará registrado que la imparte —
                    asegúrate de que sea correcto.
                  </motion.p>
                )}
              </AnimatePresence>
              <button
                type="button"
                onClick={() => setProposeOpen((v) => !v)}
                className="mt-3 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-500 transition hover:text-white"
              >
                <IconPlus className="h-3.5 w-3.5" /> ¿No encuentras al profesor o la materia? Propónlo
              </button>
              <AnimatePresence>
                {proposeOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <ProposePanel catalog={catalog} majorId={majorId} onDone={() => setProposeOpen(false)} />
                  </motion.div>
                )}
              </AnimatePresence>
            </Step>

            <Step n="03" label="Calificación" done={Object.values(scores).every((v) => v >= 1) && recommend != null}>
              <div className="grid gap-6 sm:grid-cols-2">
                {CRITERIA.map((c) => (
                  <div key={c.key}>
                    <p className="mb-2 text-sm font-medium">
                      {c.label}
                      {c.inverted && <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-ink-500">5 = más pesada</span>}
                    </p>
                    <ScaleInput
                      name={c.key}
                      value={scores[c.key]}
                      onChange={(v) => setScores((s) => ({ ...s, [c.key]: v }))}
                      low={c.low}
                      high={c.high}
                      hatched={c.inverted}
                    />
                  </div>
                ))}
              </div>
              <p className="mb-2 mt-6 text-sm font-medium">¿Recomendarías a este profesor?</p>
              <div className="grid grid-cols-2 gap-2">
                {[true, false].map((v) => (
                  <motion.button
                    key={String(v)}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setRecommend(v)}
                    aria-pressed={recommend === v}
                    className={`border py-3 font-mono text-xs uppercase tracking-widest transition ${
                      recommend === v ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-white hover:text-white'
                    }`}
                  >
                    {v ? '✓ Sí, lo recomiendo' : '✕ No lo recomiendo'}
                  </motion.button>
                ))}
              </div>
            </Step>

            <Step n="04" label="Contexto y reseña" done={!!semester && checks[4].ok && checks[5].ok}>
              <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="select-bw border border-ink-800 px-3 py-3 text-sm focus:border-white"
                  aria-label="Semestre cursado"
                >
                  <option value="">Semestre cursado…</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <p className="self-center font-mono text-[10px] uppercase tracking-widest text-ink-500">
                  Etiquetas · {tags.length}/{MAX_TAGS}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {TAGS.map((t) => {
                  const on = tags.includes(t);
                  return (
                    <motion.button
                      key={t}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => toggleTag(t)}
                      aria-pressed={on}
                      disabled={!on && tags.length >= MAX_TAGS}
                      className={`border px-2.5 py-1 text-xs transition disabled:cursor-not-allowed disabled:opacity-30 ${
                        on ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-ink-500 hover:text-white'
                      }`}
                    >
                      {on ? '− ' : '+ '}
                      {t}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-5">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX + 50))}
                  rows={7}
                  placeholder="¿Cómo son sus clases, exámenes y proyectos? ¿Qué consejo le darías a quien la va a llevar?"
                  className="w-full resize-y border border-ink-800 bg-black p-4 text-[15px] leading-relaxed placeholder:text-ink-500 focus:border-white focus:outline-none"
                  aria-label="Reseña"
                />
                <div className="mt-1 flex items-center gap-3">
                  <div className="h-1 flex-1 overflow-hidden bg-ink-900">
                    <motion.div
                      className={`h-full ${trimmed.length > COMMENT_MAX ? 'bar-hatch' : 'bg-white'}`}
                      animate={{ width: `${Math.min(100, (trimmed.length / COMMENT_MIN) * 100)}%` }}
                      transition={{ type: 'spring', stiffness: 200, damping: 30 }}
                    />
                  </div>
                  <span className={`font-mono text-[10px] tabular-nums ${trimmed.length > COMMENT_MAX ? 'text-white' : 'text-ink-500'}`}>
                    {trimmed.length}/{COMMENT_MAX}
                  </span>
                </div>
              </div>
            </Step>
          </div>
        </div>

        {/* ---------- Live checklist / submit ---------- */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="border border-ink-800 bg-ink-950/80">
            <div className="border-b border-ink-800 px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-ink-500">
              Validación en vivo
            </div>
            <div className="p-4">
              <div className="h-1.5 overflow-hidden bg-ink-900">
                <motion.div className="h-full bg-white" animate={{ width: `${progress * 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
              </div>
              <ul className="mt-4 space-y-2.5">
                {checks.map((c, i) => (
                  <motion.li key={i} className="flex items-start gap-2.5 text-sm">
                    <motion.span
                      animate={{ scale: c.ok ? [1, 1.25, 1] : 1 }}
                      transition={{ duration: 0.3 }}
                      className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center border border-white text-black transition-colors duration-200 ${
                        c.ok ? 'bg-white' : 'bg-black'
                      }`}
                    >
                      {c.ok && <IconCheck className="h-3 w-3" />}
                    </motion.span>
                    <span className={c.ok ? 'text-white' : 'text-ink-500'}>{c.label}</span>
                  </motion.li>
                ))}
              </ul>

              {major && professorId != null && (
                <p className="mt-4 border-t border-ink-900 pt-3 font-mono text-[10px] uppercase leading-relaxed tracking-widest text-ink-500">
                  {major.code} · {catalog.subjectsById.get(subjectId ?? -1)?.name ?? '—'} · {catalog.professorsById.get(professorId)?.full_name}
                </p>
              )}

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="mt-4 border border-white bg-white p-3 text-sm text-black"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              {user ? (
                <motion.button
                  whileHover={ready ? { y: -2 } : undefined}
                  whileTap={ready ? { scale: 0.97 } : undefined}
                  disabled={!ready || submitting}
                  onClick={submit}
                  className="mt-5 w-full border border-white bg-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-ink-800 disabled:bg-ink-900 disabled:text-ink-500"
                >
                  {submitting ? 'Transmitiendo…' : existingId ? 'Guardar cambios' : 'Publicar reseña'}
                </motion.button>
              ) : (
                <Link
                  href="/login"
                  className="mt-5 flex w-full items-center justify-center gap-2 border border-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest transition hover:bg-white hover:text-black"
                >
                  <IconLock className="h-4 w-4" /> Inicia sesión para publicar
                </Link>
              )}
              <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
                Tu correo nunca se muestra. Las reseñas aparecen con un alias (EST-XXXXXX) y la insignia de cuenta verificada.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
