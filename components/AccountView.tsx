'use client';

import Link from 'next/link';
import { LayoutGroup, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';
import type { Catalog, Proposal, ReviewFeedItem } from '@/lib/types';
import { friendlyError } from '@/lib/validation';
import { IconArrow, IconBookmark, IconEdit, IconLock, IconShield, IconTrash } from './icons';
import { useAuth } from './providers/AuthProvider';
import { useToast } from './providers/ToastProvider';
import { CountUp, TagChip } from './ui/Telemetry';

type Tab = 'saved' | 'reviews' | 'proposals';

export function AccountView({
  catalog,
  savedIds,
  onToggleSave,
  onOpen,
  onEdit,
  onChanged,
}: {
  catalog: Catalog;
  savedIds: Set<number>;
  onToggleSave: (id: number) => void;
  onOpen: (id: number) => void;
  onEdit: (professorId: number, subjectId: number) => void;
  onChanged: () => void;
}) {
  const { user, profile, loading, signOut } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('reviews');
  const [reviews, setReviews] = useState<ReviewFeedItem[] | null>(null);
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const userId = user?.id ?? null;
  const load = useCallback(async () => {
    if (!userId) return;
    const sb = getSupabase();
    const [r, p] = await Promise.all([
      sb.from('review_feed').select('*').eq('is_mine', true).order('updated_at', { ascending: false }),
      sb.from('proposals').select('*').order('created_at', { ascending: false }),
    ]);
    setReviews((r.data ?? []) as ReviewFeedItem[]);
    setProposals((p.data ?? []) as Proposal[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: number) => {
    const { error } = await getSupabase().from('reviews').delete().eq('id', id);
    setConfirmId(null);
    if (error) return toast(friendlyError(error), 'error');
    toast('Reseña eliminada.', 'ok');
    setReviews((list) => (list ?? []).filter((r) => r.id !== id));
    onChanged();
  };

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-16 font-mono text-xs uppercase tracking-widest text-ink-500 sm:px-6">Cargando sesión…</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mx-auto grid h-16 w-16 place-items-center border border-white"
        >
          <IconLock className="h-7 w-7" />
        </motion.div>
        <h2 className="mt-6 text-3xl font-bold tracking-tight">Tu cuenta, tus datos</h2>
        <p className="mt-3 text-ink-300">Inicia sesión para guardar profesores, publicar y administrar tus reseñas.</p>
        <Link
          href="/login"
          className="mt-8 inline-flex items-center gap-2 border border-white bg-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-black hover:text-white"
        >
          Entrar o crear cuenta <IconArrow className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const savedList = Array.from(savedIds)
    .map((id) => catalog.professorsById.get(id))
    .filter((p): p is NonNullable<typeof p> => !!p);

  const TABS: { key: Tab; label: string; count: number }[] = [
    { key: 'reviews', label: 'Mis reseñas', count: reviews?.length ?? 0 },
    { key: 'saved', label: 'Guardados', count: savedList.length },
    { key: 'proposals', label: 'Propuestas', count: proposals?.length ?? 0 },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-6 border border-ink-800 bg-ink-950/70 p-6 sm:grid-cols-[1fr_auto] sm:items-center"
      >
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Alias público</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-widest">{profile?.handle ?? '···'}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="flex items-center gap-1.5 border border-white px-2 py-1 font-mono text-[10px] uppercase tracking-widest">
              <IconShield className="h-3.5 w-3.5" /> Cuenta registrada
            </span>
            {profile && (
              <TagChip>Miembro desde {new Date(profile.created_at).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' })}</TagChip>
            )}
          </div>
          <p className="mt-3 text-xs text-ink-500">
            {user.email
              ? <>Sesión: {user.email} — solo tú ves este correo.</>
              : 'Cuenta rápida (sin correo): queda guardada en este navegador. Si cierras sesión o borras sus datos, no podrás recuperarla.'}
          </p>
        </div>
        <div className="flex gap-6">
          {TABS.map((t) => (
            <div key={t.key}>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-500">{t.label}</p>
              <p className="text-3xl font-bold">
                <CountUp value={t.count} decimals={0} />
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <LayoutGroup id="account-tabs">
          <div className="flex border border-ink-800">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`relative px-4 py-2 font-mono text-[11px] uppercase tracking-widest transition ${
                  tab === t.key ? 'text-black' : 'text-ink-300 hover:text-white'
                }`}
              >
                {tab === t.key && <motion.span layoutId="acct-tab" className="absolute inset-0 bg-white" />}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <button
          onClick={() => {
            if (
              !user.email &&
              !window.confirm('Tu cuenta no tiene correo: si cierras sesión no podrás volver a entrar a ella ni editar tus reseñas. ¿Cerrar sesión de todos modos?')
            )
              return;
            void signOut();
          }}
          className="border border-ink-800 px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-ink-300 transition hover:border-white hover:text-white"
        >
          Cerrar sesión
        </button>
      </div>

      <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-6"
        >
          {tab === 'reviews' &&
            (reviews == null ? (
              <p className="font-mono text-xs text-ink-500">Cargando…</p>
            ) : reviews.length === 0 ? (
              <Empty text="Aún no has publicado reseñas." />
            ) : (
              <ul className="space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-4 border border-ink-800 p-4">
                    <div className="min-w-0 flex-1">
                      <button onClick={() => onOpen(r.professor_id)} className="text-left font-semibold hover:underline">
                        {catalog.professorsById.get(r.professor_id)?.full_name ?? 'Profesor'}
                      </button>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-500">
                        {r.subject_name} · {r.semester_taken} · {r.helpful_count} útil
                        {r.hidden && ' · OCULTA POR REPORTES'}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-ink-300">{r.comment}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onEdit(r.professor_id, r.subject_id)}
                        className="flex items-center gap-1.5 border border-ink-800 px-3 py-2 font-mono text-[10px] uppercase tracking-widest transition hover:border-white"
                      >
                        <IconEdit className="h-3.5 w-3.5" /> Editar
                      </button>
                      {confirmId === r.id ? (
                        <motion.button
                          initial={{ scale: 0.9 }}
                          animate={{ scale: 1 }}
                          onClick={() => remove(r.id)}
                          className="border border-white bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-black"
                        >
                          ¿Confirmar? (permanente)
                        </motion.button>
                      ) : (
                        <button
                          onClick={() => setConfirmId(r.id)}
                          className="flex items-center gap-1.5 border border-ink-800 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-ink-300 transition hover:border-white hover:text-white"
                        >
                          <IconTrash className="h-3.5 w-3.5" /> Eliminar
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ))}

          {tab === 'saved' &&
            (savedList.length === 0 ? (
              <Empty text="Guarda profesores con el ícono de marcador para compararlos después." />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedList.map((p) => {
                  const s = catalog.stats.get(p.id);
                  return (
                    <motion.li layout key={p.id} className="flex items-center gap-3 border border-ink-800 p-4 transition hover:border-white">
                      <button onClick={() => onOpen(p.id)} className="min-w-0 flex-1 text-left">
                        <p className="truncate font-semibold">{p.full_name}</p>
                        <p className="font-mono text-[11px] text-ink-500">
                          {s && s.review_count > 0 ? `${s.overall?.toFixed(1)} / 5 · ${s.review_count} reseñas` : 'Sin reseñas'}
                        </p>
                      </button>
                      <button
                        onClick={() => onToggleSave(p.id)}
                        className="grid h-8 w-8 place-items-center border border-white bg-white text-black"
                        aria-label="Quitar de guardados"
                      >
                        <IconBookmark className="h-4 w-4" filled />
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            ))}

          {tab === 'proposals' &&
            (proposals == null ? (
              <p className="font-mono text-xs text-ink-500">Cargando…</p>
            ) : proposals.length === 0 ? (
              <Empty text="No has enviado propuestas. Puedes hacerlo desde la pestaña Evaluar." />
            ) : (
              <ul className="space-y-2">
                {proposals.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 border border-ink-800 p-4 text-sm">
                    <TagChip inverted={p.status === 'approved'}>
                      {p.status === 'pending' ? 'Pendiente' : p.status === 'approved' ? 'Aprobada' : 'Rechazada'}
                    </TagChip>
                    <span className="flex-1">
                      {p.professor_name ?? ''}
                      {p.professor_name && (p.subject_name || p.subject_id) ? ' · ' : ''}
                      {p.subject_name ?? (p.subject_id ? catalog.subjectsById.get(p.subject_id)?.name : '')}
                    </span>
                    <span className="font-mono text-[11px] text-ink-500">{new Date(p.created_at).toLocaleDateString('es-MX')}</span>
                  </li>
                ))}
              </ul>
            ))}
        </motion.div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="border border-dashed border-ink-800 p-10 text-center text-sm text-ink-300">{text}</p>;
}
