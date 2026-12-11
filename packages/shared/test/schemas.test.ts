import { crearTareaSchema, loginSchema, registroSchema, validarFormulario } from '../src';

const registroValido = {
  nombre: 'Ana Quispe',
  email: 'ana@correo.com',
  password: 'segura123',
  confirmarPassword: 'segura123',
};

describe('crearTareaSchema', () => {
  it('acepta un título válido y elimina espacios sobrantes', () => {
    expect(crearTareaSchema.parse({ titulo: '  Estudiar Zod  ' })).toEqual({ titulo: 'Estudiar Zod' });
  });

  it.each([
    ['', 'La tarea debe tener al menos 3 caracteres'],
    ['  ab  ', 'La tarea debe tener al menos 3 caracteres'],
    ['x'.repeat(121), 'La tarea no puede superar 120 caracteres'],
  ])('rechaza %j', (titulo, mensaje) => {
    expect(validarFormulario(crearTareaSchema, { titulo })).toEqual({ ok: false, errores: { titulo: mensaje } });
  });
});

describe('loginSchema', () => {
  it('normaliza el correo (sin espacios y en minúsculas)', () => {
    const r = validarFormulario(loginSchema, { email: '  Ana@Correo.COM ', password: 'x' });
    expect(r).toEqual({ ok: true, data: { email: 'ana@correo.com', password: 'x' } });
  });

  it('muestra un error por cada campo vacío', () => {
    expect(validarFormulario(loginSchema, { email: '', password: '' })).toEqual({
      ok: false,
      errores: { email: 'Ingresa tu correo electrónico', password: 'Ingresa tu contraseña' },
    });
  });

  it('distingue un correo con formato inválido de uno vacío', () => {
    const r = validarFormulario(loginSchema, { email: 'ana@', password: 'x' });
    expect(r).toEqual({ ok: false, errores: { email: 'Ingresa un correo electrónico válido' } });
  });
});

describe('registroSchema', () => {
  it('acepta un registro válido', () => {
    expect(registroSchema.safeParse(registroValido).success).toBe(true);
  });

  it.each([
    ['corta1', 'La contraseña debe tener al menos 8 caracteres'],
    ['solonumeros123'.replace(/[a-z]/g, '9'), 'La contraseña debe incluir al menos una letra'],
    ['sinnumeros', 'La contraseña debe incluir al menos un número'],
    [`a1${'x'.repeat(71)}`, 'La contraseña no puede superar 72 caracteres'],
  ])('aplica las reglas de contraseña segura: %s', (password, mensaje) => {
    const r = validarFormulario(registroSchema, { ...registroValido, password, confirmarPassword: password });
    expect(r).toEqual({ ok: false, errores: { password: mensaje } });
  });

  it('marca el campo confirmarPassword cuando no coincide', () => {
    const r = validarFormulario(registroSchema, { ...registroValido, confirmarPassword: 'otra1234' });
    expect(r).toEqual({ ok: false, errores: { confirmarPassword: 'Las contraseñas no coinciden' } });
  });

  it('reporta todos los errores a la vez, incluida la confirmación', () => {
    const r = validarFormulario(registroSchema, {
      nombre: 'A',
      email: 'no-es-correo',
      password: 'segura123',
      confirmarPassword: 'distinta123',
    });
    expect(r).toEqual({
      ok: false,
      errores: {
        nombre: 'El nombre debe tener al menos 2 caracteres',
        email: 'Ingresa un correo electrónico válido',
        confirmarPassword: 'Las contraseñas no coinciden',
      },
    });
  });
});
