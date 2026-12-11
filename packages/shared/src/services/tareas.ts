import { crearTareaSchema, listaTareasSchema, tareaSchema, type Tarea } from '../schemas/tarea';
import { ErrorDeValidacion, primerErrorPorCampo } from '../validation';
import type { ClienteSupabase } from './cliente';

const TABLA = 'tareas';
const COLUMNAS = 'id, user_id, titulo, completada, created_at';

/** Error de acceso a datos con un mensaje apto para el usuario. */
export class ErrorDeServicio extends Error {
  constructor(mensaje: string, options?: { cause?: unknown }) {
    super(mensaje, options);
    this.name = 'ErrorDeServicio';
  }
}

function fallar(accion: string, error: { message: string }): never {
  throw new ErrorDeServicio(`No se pudo ${accion}: ${error.message}`, { cause: error });
}

/**
 * Lista las tareas del usuario autenticado, de la más reciente a la más antigua.
 * El filtro por usuario lo aplica Row Level Security en la base de datos.
 */
export async function obtenerTareas(supabase: ClienteSupabase): Promise<Tarea[]> {
  const { data, error } = await supabase.from(TABLA).select(COLUMNAS).order('created_at', { ascending: false });
  if (error) fallar('cargar las tareas', error);
  return listaTareasSchema.parse(data ?? []);
}

export async function agregarTarea(supabase: ClienteSupabase, titulo: string): Promise<Tarea> {
  const validacion = crearTareaSchema.safeParse({ titulo });
  if (!validacion.success) throw new ErrorDeValidacion(primerErrorPorCampo(validacion.error));

  const { data, error } = await supabase
    .from(TABLA)
    .insert({ titulo: validacion.data.titulo })
    .select(COLUMNAS)
    .single();
  if (error) fallar('guardar la tarea', error);
  return tareaSchema.parse(data);
}

export async function cambiarEstadoTarea(supabase: ClienteSupabase, id: string, completada: boolean): Promise<Tarea> {
  const { data, error } = await supabase.from(TABLA).update({ completada }).eq('id', id).select(COLUMNAS).single();
  if (error) fallar('actualizar la tarea', error);
  return tareaSchema.parse(data);
}

export async function eliminarTarea(supabase: ClienteSupabase, id: string): Promise<void> {
  const { error } = await supabase.from(TABLA).delete().eq('id', id);
  if (error) fallar('eliminar la tarea', error);
}
