'use client';

import { useState } from 'react';
import { initials, photoUrl } from '@/lib/photos';
import type { Professor } from '@/lib/types';

const SIZES = {
  sm: 'h-11 w-11 text-xs',
  lg: 'h-24 w-24 text-2xl sm:h-28 sm:w-28',
};

/** Approved photo in high-contrast grayscale (fits the B&W theme), or a monogram. */
export function ProfessorAvatar({ prof, size = 'sm' }: { prof: Professor; size?: keyof typeof SIZES }) {
  const [broken, setBroken] = useState(false);
  const url = broken ? null : photoUrl(prof.photo_path);

  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden border border-ink-800 bg-ink-950 ${SIZES[size]}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Foto de ${prof.full_name}`}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover grayscale contrast-125"
        />
      ) : (
        <span className="font-mono font-bold tracking-widest text-ink-300" aria-hidden>
          {initials(prof.full_name)}
        </span>
      )}
    </span>
  );
}
