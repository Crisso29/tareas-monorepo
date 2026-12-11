import {
  agregarTarea,
  crearClienteSupabase,
  ErrorDeAutenticacion,
  ErrorDeServicio,
  ErrorDeValidacion,
  iniciarSesion,
  leerConfigSupabase,
  obtenerTareas,
  registrarUsuario,
  traducirErrorAuth,
} from '../src';
import { crearSupabaseFalso, tareaDePrueba } from './supabaseFalso';

describe('configuración de Supabase', () => {
  it('reporta credenciales faltantes con mensajes claros', () => {
    expect(leerConfigSupabase({ url: undefined, anonKey: '' })).toEqual({
      ok: false,
      problemas: ['SUPABASE_URL no es una URL válida', 'SUPABASE_ANON_KEY falta o es demasiado corta'],
    });
  });

  it('no crea el cliente con una URL inválida', () => {
    expect(() => crearClienteSupabase('tu_url_de_supabase', 'x'.repeat(40))).toThrow(/URL válida/);
  });
});

describe('servicio de tareas', () => {
  it('obtenerTareas consulta la tabla ordenada por fecha descendente', async () => {
    const falso = crearSupabaseFalso({ data: [tareaDePrueba()], error: null });
    const tareas = await obtenerTareas(falso.supabase);

    expect(tareas).toHaveLength(1);
    expect(falso.llamadas).toContainEqual({ metodo: 'from', args: ['tareas'] });
    expect(falso.llamadas).toContainEqual({ metodo: 'order', args: ['created_at', { ascending: false }] });
  });

  it('obtenerTareas rechaza respuestas con forma inesperada', async () => {
    const falso = crearSupabaseFalso({ data: [{ id: 'no-es-uuid' }], error: null });
    await expect(obtenerTareas(falso.supabase)).rejects.toThrow();
  });

  it('obtenerTareas envuelve los errores del servidor', async () => {
    const falso = crearSupabaseFalso({ data: null, error: { message: 'permission denied' } });
    await expect(obtenerTareas(falso.supabase)).rejects.toThrow(
      new ErrorDeServicio('No se pudo cargar las tareas: permission denied'),
    );
  });

  it('agregarTarea valida con Zod antes de llamar al servidor', async () => {
    const falso = crearSupabaseFalso();
    await expect(agregarTarea(falso.supabase, 'ab')).rejects.toBeInstanceOf(ErrorDeValidacion);
    expect(falso.supabase.from).not.toHaveBeenCalled();
  });

  it('agregarTarea inserta el título ya limpio', async () => {
    const falso = crearSupabaseFalso({ data: tareaDePrueba({ titulo: 'Leer la guía' }), error: null });
    const tarea = await agregarTarea(falso.supabase, '  Leer la guía  ');

    expect(tarea.titulo).toBe('Leer la guía');
    expect(falso.llamadas).toContainEqual({ metodo: 'insert', args: [{ titulo: 'Leer la guía' }] });
  });
});

describe('servicio de autenticación', () => {
  const registro = { nombre: 'Ana', email: 'ANA@correo.com ', password: 'segura123', confirmarPassword: 'segura123' };

  it('registrarUsuario no llama a Supabase si el formulario es inválido', async () => {
    const falso = crearSupabaseFalso();
    const error = await registrarUsuario(falso.supabase, { ...registro, confirmarPassword: 'x' }).catch((e) => e);

    expect(error).toBeInstanceOf(ErrorDeValidacion);
    expect(error.errores).toEqual({ confirmarPassword: 'Las contraseñas no coinciden' });
    expect(falso.auth.signUp).not.toHaveBeenCalled();
  });

  it('registrarUsuario envía datos normalizados e indica si falta confirmar el correo', async () => {
    const falso = crearSupabaseFalso();
    falso.auth.signUp.mockResolvedValue({ data: { session: null, user: {} }, error: null });

    await expect(registrarUsuario(falso.supabase, registro)).resolves.toEqual({ necesitaConfirmacion: true });
    expect(falso.auth.signUp).toHaveBeenCalledWith({
      email: 'ana@correo.com',
      password: 'segura123',
      options: { data: { nombre: 'Ana' } },
    });
  });

  it('iniciarSesion traduce las credenciales incorrectas al español', async () => {
    const falso = crearSupabaseFalso();
    falso.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { message: 'Invalid login credentials', code: 'invalid_credentials' },
    });

    await expect(iniciarSesion(falso.supabase, { email: 'ana@correo.com', password: 'x' })).rejects.toThrow(
      'Correo o contraseña incorrectos',
    );
  });

  it('traducirErrorAuth usa un mensaje genérico para códigos desconocidos', () => {
    const error = traducirErrorAuth({ message: 'boom', code: 'algo_raro' });
    expect(error).toBeInstanceOf(ErrorDeAutenticacion);
    expect(error.message).toBe('No se pudo completar la operación. Inténtalo de nuevo');
    expect(error.codigo).toBe('algo_raro');
  });
});
