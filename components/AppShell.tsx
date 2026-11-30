'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useCatalog } from '@/hooks/useCatalog';
import { useSaved } from '@/hooks/useSaved';
import type { ComposeSeed } from '@/lib/types';
import { AboutDrawer } from './AboutDrawer';
import { AccountView } from './AccountView';
import { Composer } from './Composer';
import { DonateLink } from './Donate';
import { Dossier } from './Dossier';
import { ExploreView, type Filters } from './ExploreView';
import { Header, MobileNav, type View } from './Header';
import { useAuth } from './providers/AuthProvider';
import { useToast } from './providers/ToastProvider';
import { Sheet } from './ui/Sheet';

// Light, fast view switch (a blur filter over the whole page was the main cause of lag).
const viewMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, transition: { duration: 0.08 } },
};

export default function AppShell() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const { catalog, error, loading, reload } = useCatalog();
  const saved = useSaved(user?.id ?? null);

  const [view, setView] = useState<View>('explore');
  const [filters, setFilters] = useState<Filters>({ majorId: null, subjectId: null, query: '', sort: 'rating' });
  // Keep the last id while the sheet animates out, so its content doesn't vanish mid-exit.
  const [dossierId, setDossierIdRaw] = useState<number | null>(null);
  const [dossierOpen, setDossierOpen] = useState(false);
  const setDossierId = useCallback((id: number | null) => {
    if (id != null) setDossierIdRaw(id);
    setDossierOpen(id != null);
  }, []);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Email links that fell back to the Site URL ("/") still carry the session/error in the
  // fragment → hand them to /auth/confirm (runs before AuthProvider's effect: children first).
  useEffect(() => {
    const h = window.location.hash;
    if (/access_token=|error_code=|error_description=/.test(h)) window.location.replace(`/auth/confirm${h}`);
  }, []);
  const [seed, setSeed] = useState<ComposeSeed | null>(null);

  const requireAuth = useCallback(() => {
    toast('Inicia sesión para hacer esto.', 'info');
    router.push('/login');
  }, [router, toast]);

  // Stable callback (depends on saved.toggle, not the whole hook object) so memoized cards don't re-render.
  const toggleSavedId = saved.toggle;
  const toggleSave = useCallback(
    async (id: number) => {
      const r = await toggleSavedId(id);
      if (r === 'auth') requireAuth();
      else if (r === 'error') toast('No se pudo actualizar tus guardados.', 'error');
      else toast(r === 'added' ? 'Profesor guardado.' : 'Quitado de guardados.', 'ok');
    },
    [toggleSavedId, requireAuth, toast],
  );

  const goView = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
  };

  const evaluate = (professorId: number, subjectId: number | null) => {
    setDossierId(null);
    setSeed({ professorId, subjectId, majorId: filters.majorId, nonce: Date.now() });
    goView('compose');
  };

  const closeDossier = useCallback(() => setDossierId(null), [setDossierId]);
  const closeAbout = useCallback(() => setAboutOpen(false), []);

  return (
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0">
      <Header view={view} onView={goView} onAbout={() => setAboutOpen(true)} />
      <MobileNav view={view} onView={goView} />

      <main className="flex-1">
        {loading && !catalog ? (
          <BootScreen />
        ) : error || !catalog ? (
          <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
            <div className="border border-white p-6">
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Error de conexión</p>
              <p className="mt-2">{error ?? 'No se pudo cargar el catálogo.'}</p>
              <button onClick={reload} className="mt-4 border border-white px-4 py-2 font-mono text-xs uppercase tracking-widest hover:bg-white hover:text-black">
                Reintentar
              </button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={view} {...viewMotion}>
              {view === 'explore' && (
                <ExploreView
                  catalog={catalog}
                  filters={filters}
                  setFilters={setFilters}
                  savedIds={saved.ids}
                  onToggleSave={toggleSave}
                  onOpen={setDossierId}
                />
              )}
              {view === 'compose' && (
                <Composer
                  catalog={catalog}
                  seed={seed}
                  onSubmitted={(pid) => {
                    reload();
                    goView('explore');
                    setDossierId(pid);
                  }}
                />
              )}
              {view === 'account' && (
                <AccountView
                  catalog={catalog}
                  savedIds={saved.ids}
                  onToggleSave={toggleSave}
                  onOpen={setDossierId}
                  onEdit={(pid, sid) => evaluate(pid, sid)}
                  onChanged={reload}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <footer className="border-t border-ink-800">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 font-mono text-[10px] uppercase tracking-widest text-ink-500 sm:px-6">
          <span>ITCH//EVALÚA · Reseñas de cuentas estudiantiles verificadas</span>
          <span className="flex items-center gap-5">
            <DonateLink />
            <button onClick={() => setAboutOpen(true)} className="transition hover:text-white">
              Created by <span className="text-white">Kaiser</span>
            </button>
          </span>
        </div>
      </footer>

      {catalog && (
        <Sheet open={dossierOpen && dossierId != null} onClose={closeDossier} label="Expediente del profesor">
          {dossierId != null && (
            <Dossier
              professorId={dossierId}
              catalog={catalog}
              saved={saved.ids.has(dossierId)}
              onToggleSave={() => toggleSave(dossierId)}
              onClose={closeDossier}
              onEvaluate={evaluate}
              onRequireAuth={requireAuth}
            />
          )}
        </Sheet>
      )}

      <Sheet open={aboutOpen} onClose={closeAbout} label="Acerca de" widthClass="max-w-md">
        <AboutDrawer onClose={closeAbout} />
      </Sheet>
    </div>
  );
}

function BootScreen() {
  const lines = ['Conectando a Supabase', 'Cargando carreras y materias', 'Calculando promedios en vivo'];
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <div className="max-w-md space-y-2 font-mono text-xs uppercase tracking-widest">
        {lines.map((l, i) => (
          <motion.p key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.25 }} className="text-ink-300">
            <span className="text-ink-500">[{String(i + 1).padStart(2, '0')}]</span> {l}
            <span className="blink">…</span>
          </motion.p>
        ))}
        <div className="mt-6 h-px overflow-hidden bg-ink-900">
          <motion.div className="h-full w-1/3 bg-white" animate={{ x: ['-100%', '300%'] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} />
        </div>
      </div>
    </div>
  );
}
