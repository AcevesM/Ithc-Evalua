'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useAuth } from './providers/AuthProvider';
import { DonateLink } from './Donate';
import { ThemeToggle } from './ThemeToggle';
import { PulseDot } from './ui/Telemetry';

export type View = 'explore' | 'compose' | 'account';

const TABS: { key: View; label: string; idx: string }[] = [
  { key: 'explore', label: 'Explorar', idx: '01' },
  { key: 'compose', label: 'Evaluar', idx: '02' },
  { key: 'account', label: 'Mi cuenta', idx: '03' },
];

function Clock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="tabular-nums">{now ?? '--:--:--'}</span>;
}

export function Header({ view, onView, onAbout }: { view: View; onView: (v: View) => void; onAbout: () => void }) {
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-ink-800 bg-black/85 backdrop-blur">
      {/* telemetry strip */}
      <div className="hidden border-b border-ink-900 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1 font-mono text-[10px] uppercase tracking-widest text-ink-500 sm:px-6">
          <span className="flex items-center gap-2">
            <PulseDot /> SYS·ONLINE — INSTITUTO TECNOLÓGICO DE CHIHUAHUA
          </span>
          <span className="flex items-center gap-4">
            <span>CUU · <Clock /></span>
            <DonateLink className="text-ink-300" />
            <button onClick={onAbout} className="text-ink-300 transition hover:text-white">
              Created by <span className="text-white">Kaiser</span>
            </button>
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <button onClick={() => onView('explore')} className="group flex items-center gap-3" aria-label="Inicio">
          <span className="grid h-9 w-9 place-items-center border border-white bg-white text-black transition group-hover:bg-black group-hover:text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
              <path d="M5 18V8M9.5 18v-5M14 18V5M18.5 18v-8" stroke="currentColor" strokeWidth="2" />
            </svg>
          </span>
          <span className="leading-none">
            <span className="block font-mono text-sm font-bold tracking-widest">ITCH//EVALÚA</span>
            <span className="block font-mono text-[10px] uppercase tracking-widest text-ink-500">prof.dossier v1</span>
          </span>
        </button>

        {/* desktop/tablet tabs — on phones they move to the bottom bar (MobileNav) */}
        <nav className="ml-auto hidden items-center sm:flex" aria-label="Secciones">
          {TABS.map((t) => {
            const active = view === t.key;
            return (
              <button
                key={t.key}
                onClick={() => onView(t.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-3 py-2 font-mono text-xs uppercase tracking-widest transition sm:px-4 ${
                  active ? 'text-black' : 'text-ink-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 bg-white"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">
                  <span className={`mr-1.5 hidden sm:inline ${active ? 'text-black/50' : 'text-ink-500'}`}>{t.idx}</span>
                  {t.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* light / dark switch — always visible */}
        <ThemeToggle className="ml-auto sm:ml-0" />

        {/* account / login: visible on phones (no room at sm) and from md up */}
        <div className="sm:hidden md:block">
          {user ? (
            <button
              onClick={() => onView('account')}
              className="flex items-center gap-2 border border-ink-800 px-3 py-2 font-mono text-xs uppercase tracking-widest transition hover:border-white"
            >
              <span className="h-1.5 w-1.5 bg-white" /> {profile?.handle ?? '···'}
            </button>
          ) : (
            <Link
              href="/login"
              className="border border-white px-3 py-2 font-mono text-xs uppercase tracking-widest transition hover:bg-white hover:text-black active:scale-[0.97]"
            >
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

/* ---------- Phone bottom tab bar (app-style, thumb-reachable) ---------- */
const MOBILE_ICONS: Record<View, JSX.Element> = {
  explore: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  ),
  compose: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    </svg>
  ),
  account: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  ),
};

export function MobileNav({ view, onView }: { view: View; onView: (v: View) => void }) {
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-800 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <div className="grid grid-cols-3">
        {TABS.map((t) => {
          const active = view === t.key;
          return (
            <button
              key={t.key}
              onClick={() => onView(t.key)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 font-mono text-[10px] uppercase tracking-widest transition active:scale-95 ${
                active ? 'text-white' : 'text-ink-500'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-active"
                  className="absolute inset-x-6 top-0 h-0.5 bg-white"
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                />
              )}
              {MOBILE_ICONS[t.key]}
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
