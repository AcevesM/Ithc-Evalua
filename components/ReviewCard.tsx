'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { CRITERIA, REPORT_REASONS } from '@/lib/constants';
import type { ReviewFeedItem } from '@/lib/types';
import { IconEdit, IconFlag, IconShield, IconThumb } from './icons';
import { TagChip } from './ui/Telemetry';

function Dots({ value, hatched }: { value: number; hatched?: boolean }) {
  return (
    <span className="flex gap-[3px]" aria-label={`${value} de 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className={`h-2 w-2 border ${i < value ? (hatched ? 'bar-hatch border-white' : 'border-white bg-white') : 'border-ink-800'}`}
        />
      ))}
    </span>
  );
}

export function ReviewCard({
  review,
  index,
  onVote,
  onReport,
  onEdit,
}: {
  review: ReviewFeedItem;
  index: number;
  onVote: () => void;
  onReport: (reason: string, details: string) => Promise<boolean>;
  onEdit: () => void;
}) {
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('offensive');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [reported, setReported] = useState(false);

  const date = new Date(review.created_at).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
  const edited = new Date(review.updated_at).getTime() - new Date(review.created_at).getTime() > 60_000;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28, delay: Math.min(index, 8) * 0.04 }}
      className={`border bg-black/60 ${review.is_mine ? 'border-white' : 'border-ink-800'}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink-900 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-ink-500">
        <span className="text-white">{review.author_handle}</span>
        <span className="flex items-center gap-1 text-ink-300" title="Publicada desde una cuenta autenticada; la identidad no se muestra">
          <IconShield className="h-3.5 w-3.5" /> Cuenta verificada
        </span>
        {review.author_institutional && <TagChip inverted>Correo ITCH</TagChip>}
        {review.is_mine && <TagChip inverted>Tu reseña</TagChip>}
        {review.hidden && <TagChip>Oculta por reportes</TagChip>}
        <span className="ml-auto">
          {date}
          {edited && ' · editada'}
        </span>
      </div>

      <div className="p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">{review.subject_name}</span>
          <span className="font-mono text-[11px] text-ink-500">{review.semester_taken}</span>
          <span
            className={`ml-auto border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
              review.would_recommend ? 'border-white bg-white text-black' : 'border-ink-500 text-ink-300'
            }`}
          >
            {review.would_recommend ? '✓ Recomienda' : '✕ No recomienda'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          {CRITERIA.map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-500">
              <span>{c.short}</span>
              <Dots value={review[c.key]} hatched={c.inverted} />
            </div>
          ))}
        </div>

        <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-100">{review.comment}</p>

        {review.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {review.tags.map((t) => (
              <TagChip key={t}>{t}</TagChip>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          {review.is_mine ? (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onEdit}
              className="flex items-center gap-1.5 border border-ink-800 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-300 transition hover:border-white hover:text-white"
            >
              <IconEdit className="h-3.5 w-3.5" /> Editar
            </motion.button>
          ) : (
            <>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={onVote}
                aria-pressed={review.voted_by_me}
                className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition ${
                  review.voted_by_me ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-white hover:text-white'
                }`}
              >
                <IconThumb className="h-3.5 w-3.5" filled={review.voted_by_me} /> Útil · {review.helpful_count}
              </motion.button>
              <button
                onClick={() => setReporting((v) => !v)}
                disabled={reported}
                className="ml-auto flex items-center gap-1.5 px-2 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-500 transition hover:text-white disabled:opacity-50"
              >
                <IconFlag className="h-3.5 w-3.5" /> {reported ? 'Reportada' : 'Reportar'}
              </button>
            </>
          )}
          {review.is_mine && review.helpful_count > 0 && (
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">{review.helpful_count} la marcaron útil</span>
          )}
        </div>

        <AnimatePresence>
          {reporting && (
            <motion.form
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
              onSubmit={async (e) => {
                e.preventDefault();
                setSending(true);
                const ok = await onReport(reason, details.trim());
                setSending(false);
                if (ok) {
                  setReported(true);
                  setReporting(false);
                }
              }}
            >
              <div className="mt-3 space-y-3 border border-ink-800 bg-ink-950 p-3">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ink-300">Motivo del reporte</p>
                <div className="flex flex-wrap gap-1.5">
                  {REPORT_REASONS.map((r) => (
                    <button
                      type="button"
                      key={r.value}
                      onClick={() => setReason(r.value)}
                      aria-pressed={reason === r.value}
                      className={`border px-2 py-1 text-xs transition ${
                        reason === r.value ? 'border-white bg-white text-black' : 'border-ink-800 text-ink-300 hover:border-ink-500'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <input
                  value={details}
                  onChange={(e) => setDetails(e.target.value.slice(0, 300))}
                  placeholder="Detalles (opcional)"
                  className="w-full border border-ink-800 bg-black px-3 py-2 text-sm placeholder:text-ink-500 focus:border-white focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setReporting(false)} className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-500 hover:text-white">
                    Cancelar
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    disabled={sending}
                    className="border border-white bg-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-black disabled:opacity-50"
                  >
                    {sending ? 'Enviando…' : 'Enviar reporte'}
                  </motion.button>
                </div>
                <p className="text-[11px] text-ink-500">Con 3 reportes de cuentas distintas la reseña se oculta automáticamente para revisión.</p>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}
