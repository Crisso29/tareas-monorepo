import { vi } from 'vitest';

import type { ClienteSupabase } from '../src';

type Respuesta = { data: unknown; error: { message: string; code?: string } | null };

/**
 * Doble de prueba del cliente de Supabase. Registra cada llamada encadenada
 * (`from().select().order()`) y resuelve con la respuesta configurada,
 * sin red ni base de datos real.
 */
export function crearSupabaseFalso(respuesta: Respuesta = { data: [], error: null }) {
  const llamadas: Array<{ metodo: string; args: unknown[] }> = [];
  let siguiente = respuesta;

  const consulta: Record<string, unknown> = {};
  for (const metodo of ['select', 'insert', 'update', 'delete', 'eq', 'order', 'single']) {
    consulta[metodo] = (...args: unknown[]) => {
      llamadas.push({ metodo, args });
      return consulta;
    };
  }
  // El query builder real de supabase-js es "thenable" (se usa con await); el doble lo imita a propósito.
  // oxlint-disable-next-line unicorn/no-thenable
  consulta.then = (resolver: (r: Respuesta) => unknown, rechazar: (e: unknown) => unknown) =>
    Promise.resolve(siguiente).then(resolver, rechazar);

  const auth = {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
  };

  const canal = { on: vi.fn(() => canal), subscribe: vi.fn(() => canal) };

  const cliente = {
    from: vi.fn((tabla: string) => {
      llamadas.push({ metodo: 'from', args: [tabla] });
      return consulta;
    }),
    auth,
    channel: vi.fn(() => canal),
    removeChannel: vi.fn().mockResolvedValue('ok'),
  };

  return {
    supabase: cliente as unknown as ClienteSupabase,
    auth,
    canal,
    llamadas,
    responder(r: Respuesta) {
      siguiente = r;
    },
  };
}

export const tareaDePrueba = (cambios: Partial<Record<string, unknown>> = {}) => ({
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  user_id: '0b4f1c2e-8d3a-4f5b-9c6d-1e2f3a4b5c6d',
  titulo: 'Preparar el informe del laboratorio',
  completada: false,
  created_at: '2026-12-04T15:30:00.000000+00:00',
  ...cambios,
});
