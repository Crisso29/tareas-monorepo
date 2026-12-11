import { z } from 'zod';

/** Límites del título. Deben coincidir con el CHECK de la tabla `tareas` en Supabase. */
export const TITULO_MIN = 3;
export const TITULO_MAX = 120;

export const tituloTareaSchema = z
  .string()
  .trim()
  .min(TITULO_MIN, `La tarea debe tener al menos ${TITULO_MIN} caracteres`)
  .max(TITULO_MAX, `La tarea no puede superar ${TITULO_MAX} caracteres`);

/** Datos que el usuario envía desde el formulario para crear una tarea. */
export const crearTareaSchema = z.object({
  titulo: tituloTareaSchema,
});
export type CrearTareaInput = z.input<typeof crearTareaSchema>;

/**
 * Forma de una fila de la tabla `tareas`.
 * Se valida también la respuesta del servidor: si la base de datos cambia,
 * el error aparece aquí y no como un `undefined` misterioso en la interfaz.
 */
export const tareaSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  titulo: z.string(),
  completada: z.boolean(),
  created_at: z.string(),
});
export type Tarea = z.infer<typeof tareaSchema>;

export const listaTareasSchema = z.array(tareaSchema);
