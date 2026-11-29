'use client';

import { motion } from 'framer-motion';

/** Set NEXT_PUBLIC_DONATION_URL (Ko-fi, PayPal.me, Mercado Pago link, Buy Me a Coffee…). Hidden when unset. */
const RAW = process.env.NEXT_PUBLIC_DONATION_URL ?? '';
export const DONATION_URL = /^https:\/\//i.test(RAW) ? RAW : null;

function Heart({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.6h2C13.8 6.2 15.3 5 17.4 5 21 5 23.1 8.6 21.6 11.9 19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

export function DonateLink({ className = '' }: { className?: string }) {
  if (!DONATION_URL) return null;
  return (
    <a
      href={DONATION_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 transition hover:text-white ${className}`}
    >
      <Heart className="h-3 w-3" /> Donar
    </a>
  );
}

export function DonateCard() {
  if (!DONATION_URL) return null;
  return (
    <motion.a
      href={DONATION_URL}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="group flex items-center gap-4 border border-ink-800 p-4 transition hover:border-white"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center border border-white bg-white text-black transition group-hover:bg-black group-hover:text-white">
        <Heart className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-xs font-bold uppercase tracking-widest">Apoya el proyecto</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-300">
          ITCH//EVALÚA es gratis y sin anuncios. Las donaciones pagan servidor y dominio.
        </span>
      </span>
    </motion.a>
  );
}
