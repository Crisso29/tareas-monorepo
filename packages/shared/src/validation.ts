import { z } from 'zod';

/** Un mensaje de error por campo, listo para mostrar debajo de cada input. */
export type ErroresDeCampo<T> = Partial<Record<Extract<keyof T, string>, string>>;

export type ResultadoValidacion<Entrada, Salida> =
  | { ok: true; data: Salida }
  | { ok: false; errores: ErroresDeCampo<Entrada> };

/**
 * Valida `valores` con un esquema Zod y devuelve el primer error de cada campo.
 * Es agnóstica de la plataforma: la usan los formularios web y móvil.
 */
export function validarFormulario<S extends z.ZodType<object>>(
  schema: S,
  valores: unknown,
): ResultadoValidacion<z.input<S>, z.output<S>> {
  const resultado = schema.safeParse(valores);
  if (resultado.success) return { ok: true, data: resultado.data };
  return { ok: false, errores: primerErrorPorCampo<z.input<S>>(resultado.error) };
}

/** Convierte un ZodError en `{ campo: 'primer mensaje' }`. */
export function primerErrorPorCampo<T>(error: z.ZodError): ErroresDeCampo<T> {
  const { fieldErrors } = z.flattenError(error) as { fieldErrors: Record<string, string[] | undefined> };
  const errores: Record<string, string> = {};
  for (const [campo, mensajes] of Object.entries(fieldErrors)) {
    const primero = mensajes?.[0];
    if (primero) errores[campo] = primero;
  }
  return errores as ErroresDeCampo<T>;
}

/** Error lanzado por los servicios cuando los datos no superan el esquema. */
export class ErrorDeValidacion<T = Record<string, unknown>> extends Error {
  readonly errores: ErroresDeCampo<T>;

  constructor(errores: ErroresDeCampo<T>) {
    const primero = Object.values(errores)[0];
    super(typeof primero === 'string' ? primero : 'Datos inválidos');
    this.name = 'ErrorDeValidacion';
    this.errores = errores;
  }
}
