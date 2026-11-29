'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';
import type { Catalog } from '@/lib/types';
import { abuseReason, friendlyError } from '@/lib/validation';
import { useAuth } from './providers/AuthProvider';
import { useToast } from './providers/ToastProvider';

const NEW = '__new__';

/** Students suggest missing professors/subjects; admins approve them in Supabase. */
export function ProposePanel({ catalog, majorId, onDone }: { catalog: Catalog; majorId: number | null; onDone: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const [pMajor, setPMajor] = useState<number | null>(majorId);
  const [subjectSel, setSubjectSel] = useState<string>('');
  const [subjectName, setSubjectName] = useState('');
  const [professorName, setProfessorName] = useState('');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const subjects = pMajor != null ? catalog.subjectsByMajor.get(pMajor) ?? [] : [];
  const isNewSubject = subjectSel === NEW;
  const prof = professorName.trim();
  const subj = subjectName.trim();

  const kind: 'professor' | 'subject' | 'both' | null =
    isNewSubject && subj.length >= 4 ? (prof.length >= 5 ? 'both' : 'subject') : subjectSel && prof.length >= 5 ? 'professor' : null;

  const send = async () => {
    setErr(null);
    if (!user || !kind || pMajor == null) return;
    const abuse = abuseReason(prof) ?? abuseReason(subj) ?? abuseReason(notes);
    if (abuse) return setErr(abuse);
    setSending(true);
    const { error } = await getSupabase()
      .from('proposals')
      .insert({
        user_id: user.id,
        kind,
        major_id: pMajor,
        subject_id: !isNewSubject && subjectSel ? Number(subjectSel) : null,
        subject_name: isNewSubject ? subj : null,
        professor_name: prof || null,
        notes: notes.trim() || null,
      });
    setSending(false);
    if (error) return setErr(friendlyError(error));
    toast('Propuesta enviada. Un administrador la revisará.', 'ok');
    onDone();
  };

  return (
    <div className="mt-4 space-y-3 border border-dashed border-ink-500 p-4">
      <p className="font-mono text-[10px] uppercase tracking-widest text-ink-300">Propuesta · sujeta a validación</p>
      {!user ? (
        <p className="text-sm text-ink-300">
          <Link href="/login" className="underline underline-offset-4 hover:text-white">
            Inicia sesión
          </Link>{' '}
          para proponer profesores o materias.
        </p>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={pMajor ?? ''}
              onChange={(e) => {
                setPMajor(e.target.value ? Number(e.target.value) : null);
                setSubjectSel('');
              }}
              className="select-bw border border-ink-800 px-3 py-2.5 text-sm"
              aria-label="Carrera de la propuesta"
            >
              <option value="">Carrera…</option>
              {catalog.majors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.name}
                </option>
              ))}
            </select>
            <select
              value={subjectSel}
              disabled={pMajor == null}
              onChange={(e) => setSubjectSel(e.target.value)}
              className="select-bw border border-ink-800 px-3 py-2.5 text-sm"
              aria-label="Materia de la propuesta"
            >
              <option value="">Materia…</option>
              {subjects.map(({ subject }) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
              <option value={NEW}>+ Materia nueva (no está en la lista)</option>
            </select>
          </div>
          {isNewSubject && (
            <input
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value.slice(0, 120))}
              placeholder="Nombre de la materia"
              className="w-full border border-ink-800 bg-black px-3 py-2.5 text-sm placeholder:text-ink-500 focus:border-white focus:outline-none"
            />
          )}
          <input
            value={professorName}
            onChange={(e) => setProfessorName(e.target.value.slice(0, 120))}
            placeholder={isNewSubject ? 'Nombre completo del profesor (opcional)' : 'Nombre completo del profesor'}
            className="w-full border border-ink-800 bg-black px-3 py-2.5 text-sm placeholder:text-ink-500 focus:border-white focus:outline-none"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 500))}
            placeholder="Notas para el moderador (opcional)"
            className="w-full border border-ink-800 bg-black px-3 py-2.5 text-sm placeholder:text-ink-500 focus:border-white focus:outline-none"
          />
          {err && <p className="border border-white bg-white p-2 text-sm text-black">{err}</p>}
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            disabled={!kind || sending}
            onClick={send}
            className="border border-white px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending ? 'Enviando…' : 'Enviar propuesta'}
          </motion.button>
        </>
      )}
    </div>
  );
}
