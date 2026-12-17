'use client';

import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IconArrow, IconShield } from '@/components/icons';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from '@/components/Turnstile';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client';

// 'quick': just a name (Supabase anonymous sign-in; the name becomes the public alias).
// 'email': accounts created earlier with email + password.
type Mode = 'quick' | 'email';

const MODES: { key: Mode; label: string }[] = [
  { key: 'quick', label: 'Solo tu nombre' },
  { key: 'email', label: 'Tengo cuenta con correo' },
];

// Mirrors the server rule in handle_new_user(): letters, numbers, spaces, . _ - (max 24).
const cleanName = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ._-]/g, '')
    .trim()
    .slice(0, 24);
const letterCount = (s: string) => s.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '').length;

const inputCls =
  'mt-1 w-full border border-ink-800 bg-black px-3 py-3 text-sm placeholder:text-ink-500 focus:border-white focus:outline-none';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('quick');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  // Anti-bot: Cloudflare Turnstile token (single use → reset after every attempt).
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const captchaRef = useRef<TurnstileHandle>(null);
  const needsCaptcha = !!TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'auth') {
      setMsg({ kind: 'error', text: 'No pudimos iniciar tu sesión con ese enlace. Inténtalo de nuevo.' });
    }
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!isSupabaseConfigured) return setMsg({ kind: 'error', text: 'Supabase no está configurado (.env.local).' });
    if (needsCaptcha && !captcha) return setMsg({ kind: 'error', text: 'Espera un segundo a que termine la verificación anti-bots.' });
    const sb = getSupabase();
    const captchaOpt = captcha ? { captchaToken: captcha } : {};
    setBusy(true);
    try {
      if (mode === 'quick') {
        const clean = cleanName(name);
        if (letterCount(clean) < 2) throw new Error('Escribe tu nombre o un apodo (mínimo 2 letras).');
        const { error } = await sb.auth.signInAnonymously({ options: { ...captchaOpt, data: { name: clean } } });
        if (error) throw error;
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password, options: captchaOpt });
        if (error) throw error;
      }
      router.push('/');
      router.refresh();
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Error inesperado.';
      setMsg({
        kind: 'error',
        text: /invalid login/i.test(text)
          ? 'Correo o contraseña incorrectos.'
          : /anonymous sign-ins are disabled/i.test(text)
            ? 'El acceso solo con nombre todavía no está activado. Inténtalo más tarde.'
            : /captcha/i.test(text)
              ? 'No pasó la verificación anti-bots. Inténtalo de nuevo.'
              : /rate limit|after \d+ seconds|too many/i.test(text)
                ? 'Demasiados intentos seguidos. Espera un rato e inténtalo de nuevo.'
                : text,
      });
    } finally {
      setBusy(false);
      captchaRef.current?.reset();
    }
  };

  const waiting = needsCaptcha && !captcha;

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-ink-800 p-10 lg:flex">
        <Link href="/" className="font-mono text-sm font-bold tracking-widest">
          ITCH//EVALÚA
        </Link>
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="text-6xl font-bold leading-[1.08] tracking-tighter"
          >
            Tu opinión
            <br />
            ayuda a otros
            <br />
            a <span className="mt-2 inline-block bg-white px-2 pb-1 leading-[1.05] text-black">elegir mejor.</span>
          </motion.h1>
          <ul className="mt-10 space-y-3 font-mono text-xs uppercase tracking-widest text-ink-300">
            {['Una reseña por profesor y materia', 'Sin correo ni contraseña', 'Verificación anti-bots y moderación por reportes'].map((t, i) => (
              <motion.li key={t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }} className="flex items-center gap-3">
                <span className="h-px w-6 bg-white" /> {t}
              </motion.li>
            ))}
          </ul>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Created by Kaiser</p>
      </section>

      <section className="relative flex items-center justify-center px-4 py-16 sm:px-6">
        <ThemeToggle className="absolute right-4 top-4 sm:right-6 sm:top-6" />
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md">
          <Link href="/" className="font-mono text-[10px] uppercase tracking-widest text-ink-500 hover:text-white">
            ← Volver al explorador
          </Link>
          <h2 className="mt-4 flex items-center gap-3 text-3xl font-bold tracking-tight">
            <IconShield className="h-7 w-7" /> Acceso
          </h2>
          <p className="mt-2 text-sm text-ink-300">
            {mode === 'quick'
              ? 'Escribe tu nombre o un apodo y listo. Sin correo ni contraseña.'
              : 'Entra con el correo y la contraseña de tu cuenta anterior.'}
          </p>

          <LayoutGroup id="login-modes">
            <div className="mt-8 grid grid-cols-2 border border-ink-800">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setMode(m.key);
                    setMsg(null);
                  }}
                  className={`relative py-2.5 font-mono text-[10px] uppercase tracking-widest transition ${
                    mode === m.key ? 'text-black' : 'text-ink-300 hover:text-white'
                  }`}
                >
                  {mode === m.key && <motion.span layoutId="login-mode" className="absolute inset-0 bg-white" />}
                  <span className="relative">{m.label}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === 'quick' ? (
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Tu nombre o apodo</span>
                <input
                  required
                  autoFocus
                  autoComplete="nickname"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Emi, Kaiser, Ana L."
                  className={inputCls}
                />
                <span className="mt-1.5 block text-xs text-ink-500">
                  Se mostrará en tus reseñas con un código, por ejemplo “{cleanName(name) || 'Ana'} #4F2A”.
                </span>
              </label>
            ) : (
              <>
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Correo</span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Contraseña</span>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputCls}
                  />
                </label>
              </>
            )}

            <Turnstile
              ref={captchaRef}
              onToken={(t) => {
                setCaptcha(t);
                if (t) setCaptchaFailed(false);
              }}
              onError={() => setCaptchaFailed(true)}
              className="flex justify-center"
            />
            {captchaFailed && !captcha && (
              <div className="flex items-center justify-between gap-3 border border-ink-500 p-3 text-sm">
                <span>No se pudo completar la verificación anti-bots. Desactiva VPN o bloqueadores e inténtalo otra vez.</span>
                <button
                  type="button"
                  onClick={() => {
                    setCaptchaFailed(false);
                    captchaRef.current?.reset();
                  }}
                  className="shrink-0 border border-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest hover:bg-white hover:text-black"
                >
                  Reintentar
                </button>
              </div>
            )}

            <AnimatePresence>
              {msg && (
                <motion.p
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className={`border p-3 text-sm ${msg.kind === 'error' ? 'border-white bg-white text-black' : 'border-ink-500 text-white'}`}
                >
                  {msg.text}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={busy || waiting}
              className="flex w-full items-center justify-center gap-2 border border-white bg-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-black hover:text-white disabled:opacity-50"
            >
              {busy ? 'Procesando…' : waiting ? 'Verificando…' : 'Entrar'}
              {!busy && !waiting && <IconArrow className="h-4 w-4" />}
            </motion.button>

            {mode === 'quick' && (
              <p className="font-mono text-[10px] uppercase leading-relaxed tracking-widest text-ink-500">
                Tu cuenta queda guardada en este navegador: no borres sus datos ni cierres sesión si quieres conservarla.
                Cuentas nuevas: podrás publicar 10 min después y hasta 3 reseñas al día la primera semana.
              </p>
            )}
          </form>
        </motion.div>
      </section>
    </main>
  );
}
