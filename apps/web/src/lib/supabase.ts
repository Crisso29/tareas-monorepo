import { crearClienteSupabase, leerConfigSupabase, type ClienteSupabase } from '@app/shared'

/**
 * Cliente único de Supabase para la web. Si faltan las variables de entorno,
 * no se lanza un error en blanco: la app muestra qué configurar.
 */
const config = leerConfigSupabase({
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
})

export const supabase: ClienteSupabase | null = config.ok
  ? crearClienteSupabase(config.config.url, config.config.anonKey)
  : null

export const problemasDeConfig: string[] = config.ok ? [] : config.problemas
