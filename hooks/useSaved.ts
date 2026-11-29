'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';

export type ToggleResult = 'added' | 'removed' | 'auth' | 'error';

/** Bookmarked professors for the signed-in user, with optimistic toggling. */
export function useSaved(userId: string | null) {
  const [ids, setIds] = useState<Set<number>>(() => new Set());
  const idsRef = useRef(ids);
  idsRef.current = ids;

  useEffect(() => {
    if (!userId) {
      setIds(new Set());
      return;
    }
    let cancelled = false;
    getSupabase()
      .from('saved_professors')
      .select('professor_id')
      .eq('user_id', userId)
      .then(({ data }) => {
        if (cancelled) return;
        const rows = (data ?? []) as { professor_id: number }[];
        setIds(new Set(rows.map((r) => r.professor_id)));
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggle = useCallback(
    async (professorId: number): Promise<ToggleResult> => {
      if (!userId) return 'auth';
      const had = idsRef.current.has(professorId);
      const flip = (add: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (add) next.add(professorId);
          else next.delete(professorId);
          return next;
        });
      flip(!had);
      const sb = getSupabase();
      const { error } = had
        ? await sb.from('saved_professors').delete().eq('user_id', userId).eq('professor_id', professorId)
        : await sb.from('saved_professors').insert({ user_id: userId, professor_id: professorId });
      if (error) {
        flip(had);
        return 'error';
      }
      return had ? 'removed' : 'added';
    },
    [userId],
  );

  return { ids, toggle };
}
