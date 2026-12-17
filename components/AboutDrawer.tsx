'use client';

import { motion } from 'framer-motion';
import { DonateCard } from './Donate';
import { IconClose, IconShield } from './icons';

const RULES = [
  ['Una por persona', 'Una reseña por cuenta, por profesor y materia (restricción UNIQUE en la base de datos). Puedes editarla cuando quieras.'],
  ['Cuentas protegidas', 'Solo cuentas creadas con verificación anti-bots pueden publicar, votar, reportar o guardar.'],
  ['Identidad protegida', 'Entras solo con un nombre o apodo; cada reseña muestra ese apodo con un código (ej. “Ana #4F2A”). Nunca se pide ni se muestra un correo.'],
  ['Filtro anti-troll', 'Longitud mínima/máxima, lenguaje ofensivo, enlaces, spam de caracteres y MAYÚSCULAS se bloquean en el servidor.'],
  ['Cooldowns', '60 s entre reseñas y máximo 8 por día, aplicados por triggers en Postgres. Cuentas nuevas: esperan 10 min para publicar y tienen máximo 3 al día la primera semana.'],
  ['Reportes', 'Con 3 reportes de cuentas distintas una reseña se oculta automáticamente para moderación.'],
];

export function AboutDrawer({ onClose }: { onClose: () => void }) {
  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-start justify-between">
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Acerca de · Sistema</p>
        <button onClick={onClose} className="grid h-8 w-8 place-items-center border border-ink-800 hover:border-white" aria-label="Cerrar">
          <IconClose className="h-4 w-4" />
        </button>
      </div>

      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 text-4xl font-bold leading-none tracking-tighter"
      >
        ITCH//EVALÚA
      </motion.h2>
      <p className="mt-3 text-ink-300">
        Plataforma independiente hecha por y para estudiantes del Instituto Tecnológico de Chihuahua para elegir clases con
        información real.
      </p>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="mt-6 border border-white bg-white p-4 text-black"
      >
        <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">Created by</p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-widest">KAISER</p>
      </motion.div>

      <div className="mt-4">
        <DonateCard />
      </div>

      <h3 className="mt-8 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-ink-300">
        <IconShield className="h-4 w-4" /> Protocolo anti-troll
      </h3>
      <ol className="mt-4 space-y-3">
        {RULES.map(([title, body], i) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.05 }}
            className="grid grid-cols-[28px_1fr] gap-3 border-t border-ink-900 pt-3"
          >
            <span className="font-mono text-[11px] text-ink-500">{String(i + 1).padStart(2, '0')}</span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-sm text-ink-300">{body}</span>
            </span>
          </motion.li>
        ))}
      </ol>

      <p className="mt-8 text-xs leading-relaxed text-ink-500">
        Las opiniones son de los estudiantes y no representan al ITCH ni al TecNM. Reporta cualquier reseña que contenga
        ataques personales o datos privados.
      </p>
    </div>
  );
}
