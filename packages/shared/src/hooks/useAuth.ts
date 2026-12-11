import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import type { ClienteSupabase } from '../services/cliente';

/** Sesión actual de Supabase Auth, actualizada al iniciar o cerrar sesión. */
export function useAuth(supabase: ClienteSupabase | null) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(supabase !== null);

  useEffect(() => {
    if (!supabase) return;
    let activo = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (activo) setSesion(data.session);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      if (activo) setSesion(nuevaSesion);
    });

    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, [supabase]);

  const nombre = sesion?.user.user_metadata?.nombre as string | undefined;
  return { sesion, usuario: sesion?.user ?? null, nombre: nombre ?? sesion?.user.email ?? '', cargando };
}
