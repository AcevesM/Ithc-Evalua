'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/**
 * Cloudflare Turnstile (anti-bot CAPTCHA, usually invisible to people).
 * Supabase Auth checks the token when "CAPTCHA protection" is enabled in
 * Authentication → Attack Protection (provider: Turnstile, with the secret key).
 * Without NEXT_PUBLIC_TURNSTILE_SITE_KEY this renders nothing and sign-in works as before.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('turnstile'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

export type TurnstileHandle = { reset: () => void };

export const Turnstile = forwardRef<TurnstileHandle, { onToken: (token: string | null) => void; onError?: () => void; className?: string }>(
  function Turnstile({ onToken, onError, className = '' }, ref) {
    const boxRef = useRef<HTMLDivElement>(null);
    const widgetId = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);
    onTokenRef.current = onToken;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    useImperativeHandle(ref, () => ({
      reset: () => {
        onTokenRef.current(null);
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      },
    }));

    useEffect(() => {
      if (!TURNSTILE_SITE_KEY) return;
      let cancelled = false;
      loadScript()
        .then(() => {
          if (cancelled || !boxRef.current || !window.turnstile) return;
          const light = document.documentElement.getAttribute('data-theme') === 'light';
          widgetId.current = window.turnstile.render(boxRef.current, {
            sitekey: TURNSTILE_SITE_KEY,
            theme: light ? 'light' : 'dark',
            language: 'es',
            appearance: 'interaction-only', // only shows up when Cloudflare needs a click
            callback: (t: string) => onTokenRef.current(t),
            'expired-callback': () => onTokenRef.current(null),
            'error-callback': () => {
              onTokenRef.current(null);
              onErrorRef.current?.();
            },
          });
        })
        .catch(() => {
          onTokenRef.current(null);
          onErrorRef.current?.();
        });
      return () => {
        cancelled = true;
        if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      };
    }, []);

    if (!TURNSTILE_SITE_KEY) return null;
    return <div ref={boxRef} className={className} />;
  },
);
