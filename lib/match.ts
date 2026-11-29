import { COMMON_DEPARTMENT, MAJOR_DEPARTMENTS } from './constants';
import type { Catalog } from './types';

export type Candidates = {
  /** Professors students already linked (by reviewing) to the subject / major. */
  linked: number[];
  /** Professors from a related department who haven't been linked yet. */
  related: number[];
};

/**
 * Who might teach this subject / major?
 * The professor ↔ subject map is built by students' reviews, so early on most professors
 * have no links. We therefore also suggest professors whose department matches.
 */
export function candidateProfessors(catalog: Catalog, majorId: number | null, subjectId: number | null): Candidates {
  const linkedSet = new Set<number>();
  const depts = new Set<string>();

  if (subjectId != null) {
    for (const p of catalog.profsBySubject.get(subjectId) ?? []) linkedSet.add(p);
    const area = catalog.subjectsById.get(subjectId)?.area;
    if (area) depts.add(area);
  } else if (majorId != null) {
    for (const { subject } of catalog.subjectsByMajor.get(majorId) ?? []) {
      for (const p of catalog.profsBySubject.get(subject.id) ?? []) linkedSet.add(p);
    }
    const code = catalog.majorsById.get(majorId)?.code ?? '';
    for (const d of MAJOR_DEPARTMENTS[code] ?? []) depts.add(d);
    depts.add(COMMON_DEPARTMENT);
  } else {
    return { linked: catalog.professors.map((p) => p.id), related: [] };
  }

  const related = catalog.professors
    .filter((p) => !linkedSet.has(p.id) && p.department != null && depts.has(p.department))
    .map((p) => p.id);
  return { linked: Array.from(linkedSet), related };
}
