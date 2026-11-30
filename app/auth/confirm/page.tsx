'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { EmailOtpType } from '@supabase/supabase-js';
import { IconArrow, IconShield } from '@/components/icons';
import { getSupabase } from '@/lib/supabase/client';

/**
 * Landing page for email confirmation and magic links. Works on ANY device/browser.
 *
 * Handles three link formats:
 *  1. #access_token=…&refresh_token=…  (implicit flow — Supabase default templates;
 *     the emails are requested via lib/supabase/email-client.ts)
 *  2. #error=…&error_code=otp_expired…  (link already used, expired, or pre-opened by a mail scanner)
 *  3. ?token_hash=…&type=email          (custom SMTP templates; needs a click, so scanners can't burn it)
 */
const ALLOWED_TYPES: EmailOtpType[] = ['email', 'signup', 'magiclink', 'invite', 'recovery', 'email_change'];

type State = 'ready' | 'working' | 'done' | 'error' | 'missing';

const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/');

function friendly(code: string | null, description: string | null) {
  if (code === 'otp_expired' || /expired|invalid|not found/i.test(description ?? '')) {
    return 'Este enlace ya se usó o expiró. Si ya lo abriste antes, tu cuenta probablemente ya está confirmada: inicia sesión con tu correo y contraseña.';
  }
  return description ?? 'No se pudo verificar el enlace.';
}

export default function ConfirmPage() {
  const router = useRouter();
  const [otp, setOtp] = useState<{ tokenHash: string; type: EmailOtpType } | null>(null);
  const [next, setNext] = useState('/');
  const [state, setState] = useState<State>('ready');
  const [message, setMessage] = useState('');

  const finish = (to: string) => {
    setState('done');
    window.setTimeout(() => {
      router.replace(to);
      router.refresh();
    }, 900);
  };

  useEffect(() => {
    // Runs before AuthProvider's effect (children first), so we read and clear the
    // fragment before the main client inspects the URL.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const sp = new URLSearchParams(window.location.search);
    const to = safeNext(sp.get('next'));
    setNext(to);
    const clearUrl = () => window.history.replaceState(null, '', window.location.pathname);

    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    if (accessToken && refreshToken) {
      clearUrl();
      setState('working');
      getSupabase()
        .auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error }) => {
          if (error) {
            setState('error');
            setMessage(friendly(null, error.message));
          } else finish(to);
        });
      return;
    }

    if (hash.get('error') || hash.get('error_code')) {
      clearUrl();
      setState('error');
      setMessage(friendly(hash.get('error_code'), hash.get('error_description')));
      return;
    }

    const tokenHash = sp.get('token_hash');
    const type = sp.get('type') as EmailOtpType | null;
    if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
      setOtp({ tokenHash, type });
      return;
    }
    setState('missing');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmOtp = async () => {
    if (!otp) return;
    setState('working');
    const { error } = await getSupabase().auth.verifyOtp({ token_hash: otp.tokenHash, type: otp.type });
    if (error) {
      setState('error');
      setMessage(friendly(null, error.message));
      return;
    }
    finish(next);
  };

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md border border-ink-800 bg-black/80 p-8 text-center"
      >
        <span className="mx-auto grid h-14 w-14 place-items-center border border-white">
          <IconShield className="h-7 w-7" />
        </span>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-ink-500">ITCH//EVALÚA · Verificación</p>

        {state === 'missing' && (
          <>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">Enlace incompleto</h1>
            <p className="mt-3 text-sm text-ink-300">Abre el enlace completo desde tu correo, o inicia sesión si ya confirmaste tu cuenta.</p>
          </>
        )}

        {state === 'working' && !otp && (
          <>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">Verificando…</h1>
            <p className="mt-3 text-sm text-ink-300">Un momento.</p>
          </>
        )}

        {otp && (state === 'ready' || state === 'working') && (
          <>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">Confirma tu cuenta</h1>
            <p className="mt-3 text-sm text-ink-300">Un clic más y quedas verificado para evaluar profesores.</p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={confirmOtp}
              disabled={state === 'working'}
              className="mt-8 flex w-full items-center justify-center gap-2 border border-white bg-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black transition hover:bg-black hover:text-white disabled:opacity-50"
            >
              {state === 'working' ? 'Verificando…' : 'Confirmar mi cuenta'}
              {state !== 'working' && <IconArrow className="h-4 w-4" />}
            </motion.button>
          </>
        )}

        {state === 'done' && (
          <>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">¡Cuenta verificada!</h1>
            <p className="mt-3 text-sm text-ink-300">Entrando…</p>
          </>
        )}

        {state === 'error' && (
          <>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">No se pudo verificar</h1>
            <p className="mt-3 text-sm text-ink-300">{message}</p>
          </>
        )}

        {(state === 'missing' || state === 'error') && (
          <Link
            href="/login"
            className="mt-8 flex w-full items-center justify-center gap-2 border border-white py-3.5 font-mono text-xs font-bold uppercase tracking-widest transition hover:bg-white hover:text-black"
          >
            Ir a iniciar sesión <IconArrow className="h-4 w-4" />
          </Link>
        )}
      </motion.div>
    </main>
  );
}
