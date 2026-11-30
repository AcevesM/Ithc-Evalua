import type { CriterionKey } from './types';

/** Closed vocabulary — must match public.allowed_tags() in supabase/schema.sql */
export const TAGS = [
  'Explica claro',
  'Califica justo',
  'Da asesorías',
  'Clases dinámicas',
  'Inspirador',
  'Cubre el temario',
  'Laboratorios prácticos',
  'Usa plataforma digital',
  'Exámenes difíciles',
  'Mucha tarea',
  'Proyectos pesados',
  'Muy estricto',
  'Pasa lista',
  'Llega tarde',
  'Tolerante',
] as const;

export const MAX_TAGS = 5;

export const CRITERIA: { key: CriterionKey; label: string; short: string; low: string; high: string; inverted?: boolean }[] = [
  { key: 'clarity', label: 'Claridad al enseñar', short: 'Claridad', low: 'Confuso', high: 'Clarísimo' },
  { key: 'workload', label: 'Carga / Dificultad', short: 'Carga', low: 'Ligera', high: 'Muy pesada', inverted: true },
  { key: 'vibe', label: 'Accesibilidad y ambiente', short: 'Ambiente', low: 'Distante', high: 'Excelente' },
  { key: 'punctuality', label: 'Puntualidad y temario', short: 'Puntualidad', low: 'Irregular', high: 'Impecable' },
];

/**
 * Which departments typically teach each major (by major code). Used to suggest
 * professors before students have linked them to specific subjects.
 * Ciencias Básicas teaches the common core of every major.
 */
export const MAJOR_DEPARTMENTS: Record<string, string[]> = {
  ISC: ['Sistemas y Computación'],
  IMCT: ['Metal-Mecánica', 'Eléctrica y Electrónica'],
  IIND: ['Ingeniería Industrial'],
  IELC: ['Eléctrica y Electrónica'],
  IGEM: ['Ciencias Económico-Administrativas'],
  IQUI: ['Química y Bioquímica'],
  IELE: ['Eléctrica y Electrónica'],
  IMEC: ['Metal-Mecánica'],
  IMAT: ['Ingeniería en Materiales', 'Metal-Mecánica'],
  IEME: ['Metal-Mecánica', 'Eléctrica y Electrónica'],
  ISAU: ['Metal-Mecánica', 'Eléctrica y Electrónica'],
  LADM: ['Ciencias Económico-Administrativas'],
};
export const COMMON_DEPARTMENT = 'Ciencias Básicas';

export const COMMENT_MIN = 40;
export const COMMENT_MAX = 1200;
export const CLIENT_COOLDOWN_MS = 60_000;
export const COOLDOWN_STORAGE_KEY = 'itch-evalua:last-submit';

export const INSTITUTIONAL_DOMAIN = 'chihuahua.tecnm.mx';

/** ITCH periods, newest first. Must match the CHECK on reviews.semester_taken. */
export const SEMESTERS: string[] = (() => {
  const now = new Date();
  const year = now.getFullYear();
  const out: string[] = [];
  for (let y = year; y >= year - 5; y--) {
    out.push(`Ago-Dic ${y}`, `Verano ${y}`, `Ene-Jun ${y}`);
  }
  return out;
})();

export const REPORT_REASONS: { value: string; label: string }[] = [
  { value: 'offensive', label: 'Lenguaje ofensivo' },
  { value: 'spam', label: 'Spam / sin sentido' },
  { value: 'personal_info', label: 'Datos personales' },
  { value: 'fake', label: 'Falsa / no cursó la materia' },
  { value: 'other', label: 'Otro' },
];

export type SortKey = 'rating' | 'reviews' | 'workload_low' | 'workload_high' | 'recommend' | 'name';

export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'rating', label: 'Mejor calificados' },
  { key: 'recommend', label: '% Recomienda' },
  { key: 'reviews', label: 'Más reseñas' },
  { key: 'workload_low', label: 'Menos carga' },
  { key: 'workload_high', label: 'Más carga' },
  { key: 'name', label: 'A–Z' },
];
