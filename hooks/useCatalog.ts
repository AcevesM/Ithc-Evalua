'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  Catalog,
  Major,
  MajorSubject,
  Professor,
  ProfessorStats,
  ProfessorSubject,
  ProfessorSubjectStats,
  Subject,
} from '@/lib/types';

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

function build(
  majors: Major[],
  subjects: Subject[],
  majorSubjects: MajorSubject[],
  professors: Professor[],
  profSubjects: ProfessorSubject[],
  stats: ProfessorStats[],
  subjectStats: ProfessorSubjectStats[],
): Catalog {
  const majorsById = new Map(majors.map((m) => [m.id, m]));
  const subjectsById = new Map(subjects.map((s) => [s.id, s]));
  const professorsById = new Map(professors.map((p) => [p.id, p]));

  const subjectsByMajor = new Map<number, { subject: Subject; semester: number | null }[]>();
  const majorsBySubject = new Map<number, number[]>();
  for (const ms of majorSubjects) {
    const subject = subjectsById.get(ms.subject_id);
    if (!subject) continue;
    push(subjectsByMajor, ms.major_id, { subject, semester: ms.semester });
    push(majorsBySubject, ms.subject_id, ms.major_id);
  }
  subjectsByMajor.forEach((list) =>
    list.sort((a, b) => (a.semester ?? 99) - (b.semester ?? 99) || a.subject.name.localeCompare(b.subject.name, 'es')),
  );

  const subjectsByProf = new Map<number, number[]>();
  const profsBySubject = new Map<number, number[]>();
  for (const ps of profSubjects) {
    if (!professorsById.has(ps.professor_id)) continue;
    push(subjectsByProf, ps.professor_id, ps.subject_id);
    push(profsBySubject, ps.subject_id, ps.professor_id);
  }

  const statsMap = new Map(stats.map((s) => [s.professor_id, s]));
  const subjectStatsMap = new Map(subjectStats.map((s) => [`${s.professor_id}:${s.subject_id}`, s]));

  let reviews = 0;
  let recWeighted = 0;
  for (const s of stats) {
    reviews += s.review_count;
    if (s.recommend_pct != null) recWeighted += s.recommend_pct * s.review_count;
  }

  return {
    majors,
    subjects,
    professors,
    majorsById,
    subjectsById,
    professorsById,
    subjectsByMajor,
    majorsBySubject,
    subjectsByProf,
    profsBySubject,
    stats: statsMap,
    subjectStats: subjectStatsMap,
    totals: { reviews, recommendPct: reviews ? Math.round(recWeighted / reviews) : null },
  };
}

/** Loads the entire (small) public catalog once so filtering/search is instant client-side. */
export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setError('Supabase no está configurado. Copia .env.example a .env.local y agrega tus llaves.');
      setLoading(false);
      return;
    }
    const sb = getSupabase();
    const [m, s, ms, p, ps, st, sst] = await Promise.all([
      sb.from('majors').select('id, code, name, sort_order').order('sort_order'),
      sb.from('subjects').select('id, code, name, area').order('name'),
      sb.from('major_subjects').select('major_id, subject_id, semester'),
      sb.from('professors').select('id, full_name, department, photo_path').eq('is_active', true).order('full_name'),
      sb.from('professor_subjects').select('professor_id, subject_id'),
      sb.from('professor_stats').select('*'),
      sb.from('professor_subject_stats').select('*'),
    ]);
    const failed = [m, s, ms, p, ps, st, sst].find((r) => r.error);
    if (failed?.error) {
      setError(failed.error.message);
      setLoading(false);
      return;
    }
    setCatalog(
      build(
        (m.data ?? []) as Major[],
        (s.data ?? []) as Subject[],
        (ms.data ?? []) as MajorSubject[],
        (p.data ?? []) as Professor[],
        (ps.data ?? []) as ProfessorSubject[],
        (st.data ?? []) as ProfessorStats[],
        (sst.data ?? []) as ProfessorSubjectStats[],
      ),
    );
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { catalog, error, loading, reload: load };
}
