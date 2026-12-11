import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import { z } from 'zod';

export type ClienteSupabase = SupabaseClient;

/**
 * Las credenciales se reciben como parámetros (y no leyendo `process.env`)
 * porque cada plataforma las expone distinto:
 *   - Vite:  import.meta.env.VITE_SUPABASE_URL
 *   - Expo:  process.env.EXPO_PUBLIC_SUPABASE_URL
 */
export const configSupabaseSchema = z.object({
  url: z.url({ error: 'SUPABASE_URL no es una URL válida' }),
  anonKey: z.string().min(20, 'SUPABASE_ANON_KEY falta o es demasiado corta'),
});
export type ConfigSupabase = z.input<typeof configSupabaseSchema>;

/** Devuelve la configuración válida o la lista de problemas encontrados. */
export function leerConfigSupabase(
  valores: Partial<Record<keyof ConfigSupabase, string | undefined>>,
): { ok: true; config: ConfigSupabase } | { ok: false; problemas: string[] } {
  const resultado = configSupabaseSchema.safeParse(valores);
  if (resultado.success) return { ok: true, config: resultado.data };
  return { ok: false, problemas: resultado.error.issues.map((i) => i.message) };
}

export function crearClienteSupabase(
  url: string,
  anonKey: string,
  opciones?: SupabaseClientOptions<'public'>,
): ClienteSupabase {
  const config = leerConfigSupabase({ url, anonKey });
  if (!config.ok) {
    throw new Error(`Configuración de Supabase inválida: ${config.problemas.join('; ')}`);
  }
  return createClient(config.config.url, config.config.anonKey, opciones);
}
