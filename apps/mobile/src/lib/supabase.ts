import 'react-native-url-polyfill/auto';

import { crearClienteSupabase, leerConfigSupabase, type ClienteSupabase } from '@app/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

/**
 * Cliente único de Supabase para el móvil.
 * Las variables EXPO_PUBLIC_* se escriben literalmente (process.env.EXPO_PUBLIC_...)
 * porque Expo las reemplaza al empaquetar la app.
 */
const config = leerConfigSupabase({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
});

export const supabase: ClienteSupabase | null = config.ok
  ? crearClienteSupabase(config.config.url, config.config.anonKey, {
      auth: {
        // En el teléfono no hay localStorage: la sesión se guarda en AsyncStorage.
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export const problemasDeConfig: string[] = config.ok ? [] : config.problemas;

// Renueva el token solo mientras la app está en primer plano (recomendación de Supabase).
if (supabase) {
  const cliente = supabase;
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') void cliente.auth.startAutoRefresh();
    else void cliente.auth.stopAutoRefresh();
  });
}
