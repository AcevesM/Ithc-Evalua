import { COMMENT_MAX, COMMENT_MIN } from './constants';

/**
 * Client-side mirror of public.abuse_reason() for instant feedback.
 * The database trigger is the source of truth — this can be bypassed, the DB can't.
 */
const PROFANITY =
  /(^|[^a-záéíóúüñ])(pendej[oa]s?|put[oa]s?|putiza|verga|vergas|chingad[oa]s?|chingar|ching[oa]n|culer[oa]s?|mierda|cabr[oó]n|cabronas?|jot[oa]s?|maric[oó]n|mam[oó]n|mamona|idiotas?|imb[eé]cil(es)?|est[uú]pid[oa]s?|pinche|pinches|hdp|ptm|alv|naco|fuck|shit|bitch|asshole)(?=$|[^a-záéíóúüñ])/i;
const LINKS = /(https?:\/\/|www\.|\.(com|net|org|mx|io|ly)\b|@[a-z0-9_.]{3,})/i;
const REPEATS = /(.)\1{6,}/;

export function abuseReason(text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  if (LINKS.test(t)) return 'No se permiten enlaces, correos ni menciones.';
  if (REPEATS.test(t)) return 'El texto tiene caracteres repetidos (spam).';
  if (PROFANITY.test(t)) return 'El comentario contiene lenguaje ofensivo.';
  const letters = t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '').length;
  const caps = t.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').length;
  if (letters >= 20 && caps / letters > 0.6) return 'Evita escribir todo en mayúsculas.';
  return null;
}

export function commentLengthOk(text: string) {
  const n = text.trim().length;
  return n >= COMMENT_MIN && n <= COMMENT_MAX;
}

/** Accent-insensitive, case-insensitive normalization for search. */
export function norm(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

type PgError = { code?: string; message: string };

export function friendlyError(err: PgError): string {
  switch (err.code) {
    case '23505':
      return 'Ya existe un registro igual (¿ya evaluaste a este profesor en esta materia? Puedes editarla).';
    case '23514':
      return 'Algún dato no pasó la validación (longitud del comentario, etiquetas o semestre).';
    case '42501':
      return 'No tienes permiso para esta acción. Vuelve a iniciar sesión.';
    default:
      return err.message || 'Ocurrió un error inesperado.';
  }
}
