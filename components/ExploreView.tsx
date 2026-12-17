'use client';

import { LayoutGroup, motion } from 'framer-motion';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { SORTS, type SortKey } from '@/lib/constants';
import type { Catalog, Professor, Stats } from '@/lib/types';
import { candidateProfessors } from '@/lib/match';
import { norm } from '@/lib/validation';
import { IconClose, IconSearch } from './icons';
import { Mascot } from './Mascot';
import { ProfessorCard } from './ProfessorCard';
import { CountUp, PulseDot } from './ui/Telemetry';

export type Filters = { majorId: number | null; subjectId: number | null; query: string; sort: SortKey };

type Row = { prof: Professor; stats: Stats | null };

const PAGE_SIZE = 24;

function cmpNullable(a: number | null | undefined, b: number | null | undefined, dir: 1 | -1) {
  const an = a == null;
  const bn = b == null;
  if (an && bn) return 0;
  if (an) return 1;
  if (bn) return -1;
  return (a! - b!) * dir;
}

function sortRows(rows: Row[], sort: SortKey) {
  const byName = (a: Row, b: Row) => a.prof.full_name.localeCompare(b.prof.full_name, 'es');
  const count = (r: Row) => r.stats?.review_count ?? 0;
  const val = (r: Row, k: keyof Stats) => (count(r) > 0 ? (r.stats![k] as number | null) : null);
  return [...rows].sort((a, b) => {
    switch (sort) {
      case 'rating':
        return cmpNullable(val(a, 'overall'), val(b, 'overall'), -1) || count(b) - count(a) || byName(a, b);
      case 'recommend':
        return cmpNullable(val(a, 'recommend_pct'), val(b, 'recommend_pct'), -1) || count(b) - count(a) || byName(a, b);
      case 'reviews':
        return count(b) - count(a) || byName(a, b);
      case 'workload_low':
        return cmpNullable(val(a, 'workload'), val(b, 'workload'), 1) || byName(a, b);
      case 'workload_high':
        return cmpNullable(val(a, 'workload'), val(b, 'workload'), -1) || byName(a, b);
      default:
        return byName(a, b);
    }
  });
}

function Pill({
  active,
  onClick,
  children,
  group,
  title,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  group: string;
  title?: string;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`relative shrink-0 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest transition-colors ${
        active ? 'border-white text-black' : 'border-ink-800 text-ink-300 hover:border-ink-500 hover:text-white'
      }`}
    >
      {active && (
        <motion.span layoutId={`pill-${group}`} className="absolute inset-0 bg-white" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />
      )}
      <span className="relative">{children}</span>
    </motion.button>
  );
}

export function ExploreView({
  catalog,
  filters,
  setFilters,
  savedIds,
  onToggleSave,
  onOpen,
}: {
  catalog: Catalog;
  filters: Filters;
  setFilters: (f: Filters) => void;
  savedIds: Set<number>;
  onToggleSave: (id: number) => void;
  onOpen: (id: number) => void;
}) {
  const { majorId, subjectId, sort } = filters;
  // Typing stays instant; the (heavier) filtering catches up a frame later.
  const query = useDeferredValue(filters.query);

  // Render cards in pages: 277 animated cards at once made every interaction sluggish.
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => setLimit(PAGE_SIZE), [majorId, subjectId, query, sort]);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const subjectOptions = useMemo(() => {
    if (majorId == null) return catalog.subjects.map((s) => ({ subject: s, semester: null as number | null }));
    return catalog.subjectsByMajor.get(majorId) ?? [];
  }, [catalog, majorId]);

  const groupedSubjects = useMemo(() => {
    const groups = new Map<string, typeof subjectOptions>();
    for (const o of subjectOptions) {
      const key = majorId == null ? o.subject.area : o.semester ? `Semestre ${o.semester}` : o.subject.area;
      const list = groups.get(key);
      if (list) list.push(o);
      else groups.set(key, [o]);
    }
    return Array.from(groups.entries());
  }, [subjectOptions, majorId]);

  const rows = useMemo(() => {
    const { linked, related } = candidateProfessors(catalog, majorId, subjectId);
    const q = norm(query.trim());
    const build = (ids: Iterable<number>) => {
      const out: Row[] = [];
      for (const id of ids) {
        const prof = catalog.professorsById.get(id);
        if (!prof) continue;
        if (q && !norm(prof.full_name).includes(q)) continue;
        const stats = subjectId != null ? catalog.subjectStats.get(`${id}:${subjectId}`) ?? null : catalog.stats.get(id) ?? null;
        out.push({ prof, stats });
      }
      return out;
    };
    // With a subject selected, the professors who actually teach it come first; department peers after.
    if (subjectId != null) return [...sortRows(build(linked), sort), ...sortRows(build(related), sort)];
    return sortRows(build([...linked, ...related]), sort);
  }, [catalog, majorId, subjectId, query, sort]);

  const visibleRows = rows.slice(0, limit);
  const hasMore = visibleRows.length < rows.length;

  // Auto-load the next page when the "Mostrar más" button scrolls into view.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setLimit((l) => l + PAGE_SIZE);
      },
      { rootMargin: '400px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasMore, limit]);

  const major = majorId != null ? catalog.majorsById.get(majorId) : null;
  const subject = subjectId != null ? catalog.subjectsById.get(subjectId) : null;

  const setMajor = (id: number | null) => {
    // keep the subject only if it also belongs to the new major
    const keep = id != null && subjectId != null && (catalog.majorsBySubject.get(subjectId) ?? []).includes(id);
    setFilters({ ...filters, majorId: id, subjectId: keep ? subjectId : null });
  };

  const marquee = catalog.majors.map((m) => `${m.code} — ${m.name}`);

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="relative border-b border-ink-800">
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
          {/* mascot centered in the empty right-hand area of the hero */}
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[34%] items-center justify-center lg:flex" aria-hidden>
            <Mascot className="block h-auto w-56 xl:w-72" />
          </div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-500"
          >
            <PulseDot /> Hecho por estudiantes del ITCH
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 140, damping: 20, delay: 0.05 }}
            className="mt-4 max-w-4xl text-4xl font-bold leading-[1.08] tracking-tighter sm:text-6xl lg:text-7xl"
          >
            Encuentra a tu <span className="inline-block bg-white px-2 pb-1 leading-[1.05] text-black">mejor profe</span>.<br className="hidden sm:block" /> Antes de inscribirte.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-5 max-w-xl text-base leading-relaxed text-ink-300"
          >
            Busca por carrera y materia, compara qué tan claro explica, cuánta tarea deja y cómo es su clase, y lee
            lo que opinan otros estudiantes.
          </motion.p>

          {/* phones/tablets: smaller mascot between the intro and the stats */}
          <div className="mt-6 flex justify-center lg:hidden" aria-hidden>
            <Mascot className="h-auto w-36 sm:w-44" />
          </div>

          <dl className="mt-6 grid max-w-3xl lg:mt-8 grid-cols-2 border border-ink-800 sm:grid-cols-4">
            {[
              { label: 'Profesores', value: catalog.professors.length, d: 0 },
              { label: 'Materias', value: catalog.subjects.length, d: 0 },
              { label: 'Reseñas', value: catalog.totals.reviews, d: 0 },
              { label: '% Recomienda', value: catalog.totals.recommendPct, d: 0, suffix: '%' },
            ].map((s, i) => (
              <div key={s.label} className={`px-4 py-3 ${i > 0 ? 'border-l border-ink-800' : ''} ${i === 2 ? 'max-sm:border-l-0 max-sm:border-t' : ''} ${i === 3 ? 'max-sm:border-t' : ''}`}>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-500">{s.label}</dt>
                <dd className="mt-1 text-2xl font-bold">
                  <CountUp value={s.value} decimals={s.d} suffix={s.suffix} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="overflow-hidden border-t border-ink-900 py-2" aria-hidden>
          <div className="marquee-track flex w-max gap-10 whitespace-nowrap font-mono text-[11px] uppercase tracking-widest text-ink-500">
            {[...marquee, ...marquee].map((t, i) => (
              <span key={i}>
                <span className="mr-10 text-ink-800">✕</span>
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Filters ---------- */}
      <section className="relative z-30 border-b border-ink-800 bg-black/90 backdrop-blur md:sticky md:top-[85px]">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6">
          <LayoutGroup id="majors">
            <div className="flex items-center gap-3">
              <span className="hidden w-20 shrink-0 font-mono text-[10px] uppercase tracking-widest text-ink-500 sm:block">01 Carrera</span>
              <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
                <Pill group="major" active={majorId == null} onClick={() => setMajor(null)}>
                  Todas
                </Pill>
                {catalog.majors.map((m) => (
                  <Pill key={m.id} group="major" active={majorId === m.id} onClick={() => setMajor(m.id)} title={m.name}>
                    {m.code}
                  </Pill>
                ))}
              </div>
            </div>
          </LayoutGroup>

          <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
            <label className="flex items-center gap-3">
              <span className="hidden w-20 shrink-0 font-mono text-[10px] uppercase tracking-widest text-ink-500 sm:block">02 Materia</span>
              <select
                value={subjectId ?? ''}
                onChange={(e) => setFilters({ ...filters, subjectId: e.target.value ? Number(e.target.value) : null })}
                className="select-bw w-full border border-ink-800 px-3 py-2.5 text-sm transition hover:border-ink-500 focus:border-white"
                aria-label="Materia"
              >
                <option value="">{major ? `Todas las materias de ${major.code}` : 'Todas las materias'}</option>
                {groupedSubjects.map(([group, list]) => (
                  <optgroup key={group} label={group}>
                    {list.map(({ subject: s }) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="relative flex items-center gap-3">
              <span className="hidden w-20 shrink-0 font-mono text-[10px] uppercase tracking-widest text-ink-500 sm:block md:hidden">03 Buscar</span>
              <span className="relative w-full">
                <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                <input
                  value={filters.query}
                  onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                  placeholder="Buscar profesor por nombre…"
                  className="w-full border border-ink-800 bg-black py-2.5 pl-9 pr-9 text-sm placeholder:text-ink-500 transition hover:border-ink-500 focus:border-white focus:outline-none"
                  aria-label="Buscar profesor"
                />
                {filters.query && (
                  <button
                    onClick={() => setFilters({ ...filters, query: '' })}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-500 hover:text-white"
                    aria-label="Limpiar búsqueda"
                  >
                    <IconClose className="h-3.5 w-3.5" />
                  </button>
                )}
              </span>
            </label>
          </div>

          <LayoutGroup id="sorts">
            <div className="flex items-center gap-3">
              <span className="hidden w-20 shrink-0 font-mono text-[10px] uppercase tracking-widest text-ink-500 sm:block">Ordenar</span>
              <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
                {SORTS.map((s) => (
                  <Pill key={s.key} group="sort" active={sort === s.key} onClick={() => setFilters({ ...filters, sort: s.key })}>
                    {s.label}
                  </Pill>
                ))}
              </div>
            </div>
          </LayoutGroup>
        </div>
      </section>

      {/* ---------- Results ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-500">
          <span className="text-white">
            <CountUp value={rows.length} decimals={0} />
          </span>
          <span>resultados</span>
          {major && <ActiveChip label={major.code} onClear={() => setMajor(null)} />}
          {subject && <ActiveChip label={subject.name} onClear={() => setFilters({ ...filters, subjectId: null })} />}
          {query && <ActiveChip label={`“${query}”`} onClear={() => setFilters({ ...filters, query: '' })} />}
          {(major || subject) && (
            <span className="ml-auto normal-case tracking-normal">
              {subject ? `Métricas solo de ${subject.name} · ` : ''}incluye profesores del departamento afín
            </span>
          )}
        </div>

        {rows.length === 0 ? (
          <div className="border border-dashed border-ink-800 px-6 py-16 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-ink-500">Sin coincidencias</p>
            <p className="mt-2 text-ink-300">
              {major || subject
                ? 'Prueba con “Todas” las carreras: muchos profesores aún no tienen materias vinculadas.'
                : 'Prueba otro nombre o propón al profesor desde la pestaña “Evaluar”.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleRows.map((r, i) => (
                <ProfessorCard
                  key={r.prof.id}
                  index={i % PAGE_SIZE}
                  prof={r.prof}
                  stats={r.stats}
                  subjectCount={catalog.subjectsByProf.get(r.prof.id)?.length ?? 0}
                  saved={savedIds.has(r.prof.id)}
                  onToggleSave={onToggleSave}
                  onOpen={onOpen}
                />
              ))}
            </div>
            {visibleRows.length < rows.length && (
              <div ref={sentinelRef} className="mt-8 flex justify-center">
                <button
                  onClick={() => setLimit((l) => l + PAGE_SIZE)}
                  className="border border-ink-800 px-5 py-2.5 font-mono text-[11px] uppercase tracking-widest text-ink-300 transition hover:border-white hover:text-white active:scale-[0.97]"
                >
                  Mostrar más · {rows.length - visibleRows.length} restantes
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function ActiveChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      onClick={onClear}
      className="flex items-center gap-1.5 border border-ink-800 px-2 py-1 text-ink-300 transition hover:border-white hover:text-white"
    >
      {label} <IconClose className="h-3 w-3" />
    </motion.button>
  );
}
