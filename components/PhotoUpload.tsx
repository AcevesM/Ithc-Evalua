'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { PHOTO_BUCKET, PHOTO_MAX_INPUT_BYTES, toSquareJpeg } from '@/lib/photos';
import { getSupabase } from '@/lib/supabase/client';
import type { Professor } from '@/lib/types';
import { friendlyError } from '@/lib/validation';
import { IconPlus } from './icons';
import { useAuth } from './providers/AuthProvider';
import { useToast } from './providers/ToastProvider';

/** Students propose a professor photo; it goes live only after a moderator approves it. */
export function PhotoUpload({ prof, onRequireAuth }: { prof: Professor; onRequireAuth: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const reset = () => {
    setBlob(null);
    setPreview(null);
    setAgree(false);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const pick = () => {
    if (!user) return onRequireAuth();
    inputRef.current?.click();
  };

  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('El archivo debe ser una imagen.');
    if (file.size > PHOTO_MAX_INPUT_BYTES) return setError('La imagen es demasiado grande (máx. 12 MB).');
    try {
      const out = await toSquareJpeg(file);
      setBlob(out);
      setPreview(URL.createObjectURL(out));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer la imagen.');
    }
  };

  const send = async () => {
    if (!user || !blob) return;
    setBusy(true);
    setError(null);
    const sb = getSupabase();
    const path = `submissions/${user.id}/${prof.id}-${Date.now()}.jpg`;
    // Row first: the DB enforces the 3-per-day limit before any file is stored.
    const { error: rowError } = await sb.from('professor_photos').insert({ professor_id: prof.id, user_id: user.id, path });
    if (rowError) {
      setBusy(false);
      return setError(friendlyError(rowError));
    }
    const { error: upError } = await sb.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    setBusy(false);
    if (upError) return setError(`No se pudo subir la imagen: ${upError.message}`);
    toast('Foto enviada. Aparecerá cuando un moderador la apruebe.', 'ok');
    reset();
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      {!preview && (
        <button
          type="button"
          onClick={pick}
          className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-500 transition hover:text-white"
        >
          <IconPlus className="h-3.5 w-3.5" /> {prof.photo_path ? 'Proponer otra foto' : 'Subir foto del profesor'}
        </button>
      )}
      {error && !preview && <p className="mt-2 text-xs text-white">{error}</p>}

      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex flex-wrap items-start gap-4 border border-dashed border-ink-500 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Vista previa" className="h-24 w-24 border border-ink-800 object-cover grayscale contrast-125" />
              <div className="min-w-[200px] flex-1 space-y-3">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ink-300">Revisión de moderador requerida</p>
                <label className="flex items-start gap-2 text-xs leading-relaxed text-ink-300">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-white" />
                  Es una foto pública o institucional de {prof.full_name}, no fue tomada a escondidas y no es ofensiva ni editada.
                </label>
                {error && <p className="border border-white bg-white p-2 text-xs text-black">{error}</p>}
                <div className="flex gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    disabled={!agree || busy}
                    onClick={send}
                    className="border border-white bg-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-black disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busy ? 'Subiendo…' : 'Enviar para revisión'}
                  </motion.button>
                  <button type="button" onClick={reset} className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-500 hover:text-white">
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
