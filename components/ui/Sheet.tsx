'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';

/** Spring-driven side sheet with backdrop, Esc-to-close and scroll lock. */
export function Sheet({
  open,
  onClose,
  label,
  side = 'right',
  widthClass = 'max-w-3xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  side?: 'right' | 'left';
  widthClass?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => panelRef.current?.focus(), 50);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  const offX = side === 'right' ? '100%' : '-100%';

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="sheet" className="fixed inset-0 z-50" initial={{ opacity: 1 }} exit={{ opacity: 1 }}>
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={`absolute top-0 ${side === 'right' ? 'right-0 border-l' : 'left-0 border-r'} h-full w-full ${widthClass} overflow-y-auto border-ink-800 bg-black outline-none`}
            initial={{ x: offX }}
            animate={{ x: 0 }}
            exit={{ x: offX }}
            transition={{ type: 'spring', stiffness: 280, damping: 34 }}
          >
            <div className="bg-grid-fine pointer-events-none absolute inset-x-0 top-0 h-48 opacity-60" aria-hidden />
            <div className="relative">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
