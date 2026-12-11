import { z } from 'zod';

/**
 * TAREA DEL LABORATORIO: esquemas compartidos de login y registro.
 * Web y móvil importan exactamente estos esquemas, así que las reglas y los
 * mensajes de error son idénticos en ambas plataformas.
 */

export const PASSWORD_MIN = 8;
/** bcrypt (usado por Supabase Auth) solo considera los primeros 72 bytes. */
export const PASSWORD_MAX = 72;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Ingresa tu correo electrónico')
  .pipe(z.email('Ingresa un correo electrónico válido'));

const passwordSeguraSchema = z
  .string()
  .min(PASSWORD_MIN, `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres`)
  .max(PASSWORD_MAX, `La contraseña no puede superar ${PASSWORD_MAX} caracteres`)
  .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra')
  .regex(/\d/, 'La contraseña debe incluir al menos un número');

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
export const loginSchema = z.object({
  email: emailSchema,
  // En el login no se repiten las reglas de fortaleza: solo se exige que no esté vacía.
  password: z.string().min(1, 'Ingresa tu contraseña'),
});
export type LoginInput = z.input<typeof loginSchema>;
export type LoginData = z.output<typeof loginSchema>;

// ---------------------------------------------------------------------------
// Registro
// ---------------------------------------------------------------------------
const registroBaseSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(60, 'El nombre no puede superar 60 caracteres'),
  email: emailSchema,
  password: passwordSeguraSchema,
  confirmarPassword: z.string().min(1, 'Confirma tu contraseña'),
});

export const registroSchema = registroBaseSchema.refine((datos) => datos.password === datos.confirmarPassword, {
  error: 'Las contraseñas no coinciden',
  path: ['confirmarPassword'],
  // Compara las contraseñas aunque otros campos (nombre, correo) tengan errores,
  // para que el usuario vea todos los problemas en un solo intento.
  when: (payload) =>
    registroBaseSchema.pick({ password: true, confirmarPassword: true }).safeParse(payload.value).success,
});
export type RegistroInput = z.input<typeof registroSchema>;
export type RegistroData = z.output<typeof registroSchema>;
