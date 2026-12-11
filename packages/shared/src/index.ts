/**
 * API pública de @app/shared.
 * Las apps importan SOLO desde aquí (`import { ... } from '@app/shared'`),
 * nunca desde rutas internas: así se puede reorganizar el paquete sin romperlas.
 */
export * from './schemas/tarea';
export * from './schemas/auth';
export * from './validation';
export * from './services/cliente';
export * from './services/tareas';
export * from './services/auth';
export * from './hooks/useFormulario';
export * from './hooks/useAuth';
export * from './hooks/useTareas';
