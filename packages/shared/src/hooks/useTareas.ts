import { useCallback, useEffect, useRef, useState } from 'react';

import type { Tarea } from '../schemas/tarea';
import type { ClienteSupabase } from '../services/cliente';
import { agregarTarea, cambiarEstadoTarea, eliminarTarea, obtenerTareas } from '../services/tareas';

/**
 * Tareas del usuario con sincronización en tiempo real:
 * lo que se agrega en la web aparece en el móvil sin recargar (y viceversa).
 */
export function useTareas(supabase: ClienteSupabase | null, userId: string | null) {
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tareasRef = useRef(tareas);
  tareasRef.current = tareas;

  const recargar = useCallback(async () => {
    if (!supabase || !userId) return;
    try {
      setTareas(await obtenerTareas(supabase));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las tareas');
    }
  }, [supabase, userId]);

  useEffect(() => {
    if (!supabase || !userId) {
      setTareas([]);
      return;
    }
    setCargando(true);
    void recargar().finally(() => setCargando(false));

    // Realtime respeta Row Level Security: solo llegan cambios de este usuario.
    const canal = supabase
      .channel(`tareas-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tareas', filter: `user_id=eq.${userId}` }, () => {
        void recargar();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(canal);
    };
  }, [supabase, userId, recargar]);

  /** Lanza ErrorDeValidacion si el título no cumple el esquema (el formulario lo muestra). */
  const agregar = useCallback(
    async (titulo: string) => {
      if (!supabase) return;
      const nueva = await agregarTarea(supabase, titulo);
      setTareas((prev) => (prev.some((t) => t.id === nueva.id) ? prev : [nueva, ...prev]));
    },
    [supabase],
  );

  /** Actualización optimista: la interfaz cambia al instante y se revierte si falla. */
  const alternar = useCallback(
    async (tarea: Tarea) => {
      if (!supabase) return;
      const anterior = tareasRef.current;
      setTareas((prev) => prev.map((t) => (t.id === tarea.id ? { ...t, completada: !t.completada } : t)));
      try {
        await cambiarEstadoTarea(supabase, tarea.id, !tarea.completada);
      } catch (e) {
        setTareas(anterior);
        setError(e instanceof Error ? e.message : 'No se pudo actualizar la tarea');
      }
    },
    [supabase],
  );

  const eliminar = useCallback(
    async (id: string) => {
      if (!supabase) return;
      const anterior = tareasRef.current;
      setTareas((prev) => prev.filter((t) => t.id !== id));
      try {
        await eliminarTarea(supabase, id);
      } catch (e) {
        setTareas(anterior);
        setError(e instanceof Error ? e.message : 'No se pudo eliminar la tarea');
      }
    },
    [supabase],
  );

  const pendientes = tareas.filter((t) => !t.completada).length;
  return { tareas, pendientes, cargando, error, recargar, agregar, alternar, eliminar };
}
