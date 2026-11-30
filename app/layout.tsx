import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import { Providers } from '@/components/providers/Providers';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import './globals.css';

const sans = Space_Grotesk({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'ITCH · Evalúa — Evaluación de profesores',
  description:
    'Evalúa y consulta profesores del Instituto Tecnológico de Chihuahua por carrera y materia. Reseñas de cuentas verificadas. Created by Kaiser.',
  authors: [{ name: 'Kaiser' }],
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme is set by THEME_INIT_SCRIPT before React hydrates → suppress the expected mismatch.
    <html lang="es" data-theme="dark" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-black text-white">
        <div className="bg-grid fixed inset-0 z-0" aria-hidden />
        <div className="vignette" aria-hidden />
        <div className="scanlines" aria-hidden />
        <Providers>
          <div className="relative z-10">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
