'use client';

/**
 * ITCH//EVALÚA mascot — an original chubby black cat.
 * Drawn black-on-black with a thin white rim (outline) so it reads on the dark theme
 * without a background card.
 * Animations (CSS, disabled with prefers-reduced-motion):
 *  - pupils look around · eyes blink · mouth opens in a little "miau".
 */

// Silhouette parts, reused twice: once with a thick white stroke (the rim), once filled black on top.
const TAIL = 'M170 236 C214 234 222 196 204 176 C196 168 186 172 190 182';
const BODY = 'M58 238 C52 196 66 166 92 152 L148 152 C174 166 188 196 182 238 Z';
const EAR_L = 'M58 92 Q50 46 64 36 Q76 30 108 62 Z';
const EAR_R = 'M182 92 Q190 46 176 36 Q164 30 132 62 Z';

export function Mascot({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} role="img" aria-label="Mascota de ITCH Evalúa: gato negro">
      {/* rim: everything stroked, then covered by the black fill → only the outer outline remains.
          Follows the theme foreground: white on dark, black (blends in) on light. */}
      <g className="fill-white stroke-white" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d={TAIL} fill="none" strokeWidth="18" />
        <path d={BODY} />
        <path d={EAR_L} />
        <path d={EAR_R} />
        <ellipse cx="120" cy="112" rx="74" ry="60" />
      </g>

      {/* black silhouette */}
      <path d={TAIL} fill="none" stroke="#000" strokeWidth="13" strokeLinecap="round" />
      <path d={BODY} fill="#000" />
      <path d={EAR_L} fill="#000" />
      <path d={EAR_R} fill="#000" />
      <ellipse cx="120" cy="112" rx="74" ry="60" fill="#000" />

      {/* inner ears */}
      <path d="M66 78 Q62 52 70 46 Q78 44 96 62" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.45" />
      <path d="M174 78 Q178 52 170 46 Q162 44 144 62" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.45" />

      {/* whiskers */}
      <g className="stroke-white" strokeWidth="2.5" strokeLinecap="round">
        <path d="M70 128 L16 120" />
        <path d="M72 138 L20 146" />
        <path d="M170 128 L224 120" />
        <path d="M168 138 L220 146" />
      </g>

      {/* eyes: blink (outer group) + look around (pupils) */}
      <g className="mascot-eyes">
        <circle cx="90" cy="106" r="19" fill="#fff" />
        <circle cx="150" cy="106" r="19" fill="#fff" />
        <g className="mascot-pupils">
          <circle cx="90" cy="108" r="9" fill="#000" />
          <circle cx="150" cy="108" r="9" fill="#000" />
          <circle cx="93" cy="104" r="2.5" fill="#fff" />
          <circle cx="153" cy="104" r="2.5" fill="#fff" />
        </g>
      </g>

      {/* nose */}
      <path d="M115 130 Q120 127 125 130 Q122 135 120 136 Q118 135 115 130 Z" fill="#fff" />

      {/* mouth: "ω" normally, opens into a small "miau" */}
      <path
        className="mascot-mouth-closed"
        d="M108 140 Q114 148 120 140 Q126 148 132 140"
        fill="none"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="mascot-mouth-open">
        <path d="M110 140 Q120 136 130 140 Q129 156 120 158 Q111 156 110 140 Z" fill="#fff" />
        <path d="M114 151 Q120 147 126 151 Q124 156 120 156 Q116 156 114 151 Z" fill="#000" opacity="0.35" />
      </g>
    </svg>
  );
}
