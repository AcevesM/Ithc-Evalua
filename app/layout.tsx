import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import { Providers } from '@/components/providers/Providers';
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
  themeColor: '#000000',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${sans.variable} ${mono.variable}`}>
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
