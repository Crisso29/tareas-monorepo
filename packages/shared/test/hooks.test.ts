import { act, renderHook, waitFor } from '@testing-library/react';

import { ErrorDeValidacion, registroSchema, useFormulario, useTareas } from '../src';
import { crearSupabaseFalso, tareaDePrueba } from './supabaseFalso';

const vacio = { nombre: '', email: '', password: '', confirmarPassword: '' };

describe('useFormulario', () => {
  it('muestra los errores por campo y no ejecuta la acción si el formulario es inválido', async () => {
    const accion = vi.fn();
    const { result } = renderHook(() => useFormulario(registroSchema, vacio));

    let exito = true;
    await act(async () => {
      exito = await result.current.enviar(accion);
    });

    expect(exito).toBe(false);
    expect(accion).not.toHaveBeenCalled();
    expect(Object.keys(result.current.errores)).toEqual(['nombre', 'email', 'password', 'confirmarPassword']);
  });

  it('borra el error de un campo cuando el usuario lo corrige', async () => {
    const { result } = renderHook(() => useFormulario(registroSchema, vacio));
    await act(async () => {
      await result.current.enviar(vi.fn());
    });

    act(() => result.current.cambiar('nombre', 'Ana'));

    expect(result.current.errores.nombre).toBeUndefined();
    expect(result.current.errores.email).toBeDefined();
  });

  it('entrega los datos transformados por el esquema', async () => {
    const accion = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useFormulario(registroSchema, { nombre: ' Ana ', email: 'ANA@X.COM', password: 'clave1234', confirmarPassword: 'clave1234' }),
    );

    await act(async () => {
      await result.current.enviar(accion);
    });

    expect(accion).toHaveBeenCalledWith({ nombre: 'Ana', email: 'ana@x.com', password: 'clave1234', confirmarPassword: 'clave1234' });
  });

  it('muestra los errores del servidor: por campo o generales', async () => {
    const { result } = renderHook(() =>
      useFormulario(registroSchema, { nombre: 'Ana', email: 'a@x.com', password: 'clave1234', confirmarPassword: 'clave1234' }),
    );

    await act(async () => {
      await result.current.enviar(() => Promise.reject(new ErrorDeValidacion({ email: 'Correo ya usado' })));
    });
    expect(result.current.errores).toEqual({ email: 'Correo ya usado' });

    await act(async () => {
      await result.current.enviar(() => Promise.reject(new Error('Sin conexión')));
    });
    expect(result.current.errorGeneral).toBe('Sin conexión');
  });
});

describe('useTareas', () => {
  it('no consulta nada sin usuario autenticado', () => {
    const falso = crearSupabaseFalso();
    renderHook(() => useTareas(falso.supabase, null));
    expect(falso.supabase.from).not.toHaveBeenCalled();
  });

  it('carga las tareas y se suscribe a los cambios en tiempo real del usuario', async () => {
    const falso = crearSupabaseFalso({ data: [tareaDePrueba()], error: null });
    const { result, unmount } = renderHook(() => useTareas(falso.supabase, 'usuario-1'));

    await waitFor(() => expect(result.current.tareas).toHaveLength(1));
    expect(result.current.pendientes).toBe(1);
    expect(falso.canal.on).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({ table: 'tareas', filter: 'user_id=eq.usuario-1' }),
      expect.any(Function),
    );

    unmount();
    expect(falso.supabase.removeChannel).toHaveBeenCalled();
  });

  it('revierte la actualización optimista si el servidor falla', async () => {
    const falso = crearSupabaseFalso({ data: [tareaDePrueba()], error: null });
    const { result } = renderHook(() => useTareas(falso.supabase, 'usuario-1'));
    await waitFor(() => expect(result.current.tareas).toHaveLength(1));

    falso.responder({ data: null, error: { message: 'sin conexión' } });
    await act(async () => {
      await result.current.eliminar(tareaDePrueba().id);
    });

    expect(result.current.tareas).toHaveLength(1);
    expect(result.current.error).toBe('No se pudo eliminar la tarea: sin conexión');
  });
});
