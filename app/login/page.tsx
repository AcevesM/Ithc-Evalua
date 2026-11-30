'use client';

import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IconArrow, IconShield } from '@/components/icons';
import { ThemeToggle } from '@/components/ThemeToggle';
import { INSTITUTIONAL_DOMAIN } from '@/lib/constants';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getEmailAuthClient } from '@/lib/supabase/email-client';

type Mode = 'signin' | 'signup' | 'magic';

const MODES: { key: Mode; label: string }[] = [
  { key: 'signin', label: 'Entrar' },
  { key: 'signup', label: 'Crear cuenta' },
  { key: 'magic', label: 'Enlace mágico' },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  // "Reenviar correo" appears after sign-up or when login fails because the email isn't confirmed.
  const [canResend, setCanResend] = useState(false);
  const [resendWait, setResendWait] = useState(0);

  useEffect(() => {
    if (resendWait <= 0) return;
    const t = window.setTimeout(() => setResendWait((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendWait]);

  const SPAM_HINT =
    'Si no lo ves en unos minutos, revisa “Correo no deseado” / Spam (en el correo del Tec, Outlook suele mandarlo ahí o a la pestaña “Otros”).';

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'auth') {
      setMsg({
        kind: 'error',
        text: 'No pudimos iniciar tu sesión con ese enlace (pasa si lo abriste en otro navegador o ya lo habías usado). Si ya confirmaste tu correo, entra con tu correo y contraseña.',
      });
    }
  }, []);

  // Email links land on /auth/confirm, which works on any device (see lib/supabase/email-client.ts).
  const redirectTo = () => `${window.location.origin}/auth/confirm`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!isSupabaseConfigured) return setMsg({ kind: 'error', text: 'Supabase no está configurado (.env.local).' });
    const sb = getSupabase();
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
        router.refresh();
      } else if (mode === 'signup') {
        if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
        const { data, error } = await getEmailAuthClient().auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } });
        if (error) throw error;
        if (data.session) {
          // Email confirmation disabled in Supabase → hand the session to the main (cookie) client.
          await sb.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
          router.push('/');
          router.refresh();
        } else {
          setMsg({ kind: 'ok', text: `Te enviamos un correo de confirmación. Ábrelo para activar tu cuenta verificada. ${SPAM_HINT}` });
          setCanResend(true);
          setResendWait(60);
        }
      } else {
        const { error } = await getEmailAuthClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
        if (error) throw error;
        setMsg({ kind: 'ok', text: 'Revisa tu correo: te enviamos un enlace para entrar sin contraseña.' });
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Error inesperado.';
      const notConfirmed = /not confirmed/i.test(text);
      if (notConfirmed) setCanResend(true);
      setMsg({
        kind: 'error',
        text: /invalid login/i.test(text)
          ? 'Correo o contraseña incorrectos.'
          : notConfirmed
            ? `Tu correo aún no está confirmado. Abre el enlace que te enviamos o pide uno nuevo abajo. ${SPAM_HINT}`
            : /rate limit|after \d+ seconds|too many/i.test(text)
              ? 'Se enviaron demasiados correos seguidos. Espera un minuto e inténtalo de nuevo.'
              : text,
      });
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!email || resendWait > 0) return;
    setBusy(true);
    const { error } = await getEmailAuthClient().auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo() } });
    setBusy(false);
    setResendWait(60);
    setMsg(
      error
        ? {
            kind: 'error',
            text: /after \d+ seconds|rate limit/i.test(error.message)
              ? 'Espera un poco antes de pedir otro correo (límite de envíos).'
              : error.message,
          }
        : { kind: 'ok', text: `Listo, te reenviamos el correo de confirmación a ${email}. ${SPAM_HINT}` },
    );
  };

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
            className="text-6xl font-bold leading-[0.95] tracking-tighter"
          >
            Una voz.
            <br />
            Una cuenta.
            <br />
            <span className="bg-white px-2 text-black">Cero trolls.</span>
          </motion.h1>
          <ul className="mt-10 space-y-3 font-mono text-xs uppercase tracking-widest text-ink-300">
            {['Una reseña por profesor y materia', 'Tu correo nunca es público', 'Moderación automática por reportes'].map((t, i) => (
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
            <IconShield className="h-7 w-7" /> Acceso verificado
          </h2>
          <p className="mt-2 text-sm text-ink-300">
            Recomendado: usa tu correo institucional <span className="font-mono text-white">@{INSTITUTIONAL_DOMAIN}</span> para obtener la
            insignia “Correo ITCH”.
          </p>

          <LayoutGroup id="login-modes">
            <div className="mt-8 grid grid-cols-3 border border-ink-800">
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
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Correo</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`tu.matricula@${INSTITUTIONAL_DOMAIN}`}
                className="mt-1 w-full border border-ink-800 bg-black px-3 py-3 text-sm placeholder:text-ink-500 focus:border-white focus:outline-none"
              />
            </label>
            <AnimatePresence initial={false}>
              {mode !== 'magic' && (
                <motion.label
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="block overflow-hidden"
                >
                  <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Contraseña</span>
                  <input
                    type="password"
                    required
                    minLength={mode === 'signup' ? 8 : undefined}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full border border-ink-800 bg-black px-3 py-3 text-sm focus:border-white focus:outline-none"
                  />
                </motion.label>
              )}
            </AnimatePresence>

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
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 border border-white bg-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-black hover:text-white disabled:opacity-50"
            >
              {busy ? 'Procesando…' : mode === 'signin' ? 'Entrar' : mode === 'signup' ? 'Crear cuenta' : 'Enviar enlace'}
              {!busy && <IconArrow className="h-4 w-4" />}
            </motion.button>

            {canResend && (
              <button
                type="button"
                onClick={resend}
                disabled={busy || resendWait > 0 || !email}
                className="w-full border border-ink-800 py-3 font-mono text-[11px] uppercase tracking-widest text-ink-300 transition hover:border-white hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resendWait > 0 ? `Reenviar correo de confirmación (${resendWait}s)` : 'Reenviar correo de confirmación'}
              </button>
            )}
          </form>
        </motion.div>
      </section>
    </main>
  );
}
