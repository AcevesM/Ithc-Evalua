import { getSupabase } from './supabase/client';

export const PHOTO_BUCKET = 'professor-photos';
export const PHOTO_SIZE = 480;
export const PHOTO_MAX_INPUT_BYTES = 12 * 1024 * 1024;

export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return getSupabase().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

/**
 * Center-crops (slightly biased to the top, where faces usually are) and re-encodes to a
 * 480×480 JPEG. Re-encoding through a canvas also strips EXIF metadata such as GPS location.
 */
export async function toSquareJpeg(file: File, size = PHOTO_SIZE): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const sx = (bmp.width - side) / 2;
  const sy = (bmp.height - side) * 0.3;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no pudo procesar la imagen.');
  ctx.drawImage(bmp, sx, sy, side, side, 0, 0, size, size);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen.'))), 'image/jpeg', 0.85),
  );
}

export function initials(fullName: string) {
  const words = fullName.split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(w));
  if (words.length === 0) return '?';
  const first = words[0][0];
  // "Nombre(s) ApellidoP ApellidoM" → first name + paternal surname
  const surname = words.length >= 3 ? words[words.length - 2] : words[words.length - 1];
  return (first + (words.length > 1 ? surname[0] : '')).toUpperCase();
}
