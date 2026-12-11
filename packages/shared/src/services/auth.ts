import type { AuthError } from '@supabase/supabase-js';

import { loginSchema, registroSchema, type LoginInput, type RegistroInput } from '../schemas/auth';
import { ErrorDeValidacion, validarFormulario } from '../validation';
import type { ClienteSupabase } from './cliente';

/** Mensajes en español para los códigos de error más comunes de Supabase Auth. */
const MENSAJES_AUTH: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos',
  email_not_confirmed: 'Confirma tu correo antes de iniciar sesión (revisa tu bandeja de entrada)',
  user_already_exists: 'Ya existe una cuenta con ese correo',
  email_exists: 'Ya existe una cuenta con ese correo',
  weak_password: 'La contraseña es demasiado débil',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo',
  signup_disabled: 'El registro de usuarios está desactivado en este proyecto',
};

export class ErrorDeAutenticacion extends Error {
  readonly codigo: string | undefined;

  constructor(mensaje: string, codigo?: string, options?: { cause?: unknown }) {
    super(mensaje, options);
    this.name = 'ErrorDeAutenticacion';
    this.codigo = codigo;
  }
}

export function traducirErrorAuth(error: Pick<AuthError, 'message' | 'code'>): ErrorDeAutenticacion {
  const mensaje = (error.code && MENSAJES_AUTH[error.code]) || 'No se pudo completar la operación. Inténtalo de nuevo';
  return new ErrorDeAutenticacion(mensaje, error.code, { cause: error });
}

export interface ResultadoRegistro {
  /** true si Supabase exige confirmar el correo antes de iniciar sesión. */
  necesitaConfirmacion: boolean;
}

/**
 * Registra un usuario. Vuelve a validar con el mismo esquema que el formulario:
 * la validación de la interfaz mejora la experiencia, esta protege los datos.
 */
export async function registrarUsuario(supabase: ClienteSupabase, valores: RegistroInput): Promise<ResultadoRegistro> {
  const validacion = validarFormulario(registroSchema, valores);
  if (!validacion.ok) throw new ErrorDeValidacion(validacion.errores);

  const { nombre, email, password } = validacion.data;
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { nombre } } });
  if (error) throw traducirErrorAuth(error);
  return { necesitaConfirmacion: data.session === null };
}

export async function iniciarSesion(supabase: ClienteSupabase, valores: LoginInput): Promise<void> {
  const validacion = validarFormulario(loginSchema, valores);
  if (!validacion.ok) throw new ErrorDeValidacion(validacion.errores);

  const { error } = await supabase.auth.signInWithPassword(validacion.data);
  if (error) throw traducirErrorAuth(error);
}

export async function cerrarSesion(supabase: ClienteSupabase): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw traducirErrorAuth(error);
}
