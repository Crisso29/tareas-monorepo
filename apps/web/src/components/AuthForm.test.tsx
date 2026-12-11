import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { AuthForm } from './AuthForm'

function renderizar() {
  const onLogin = vi.fn().mockResolvedValue(undefined)
  const onRegistro = vi.fn().mockResolvedValue(false)
  const usuario = userEvent.setup()
  render(<AuthForm onLogin={onLogin} onRegistro={onRegistro} />)
  return { onLogin, onRegistro, usuario }
}

/** Mensaje de error enlazado al input mediante aria-describedby. */
function errorDe(etiqueta: string) {
  const input = screen.getByLabelText(etiqueta)
  const id = input.getAttribute('aria-describedby')
  return id ? document.getElementById(id)?.textContent : null
}

describe('AuthForm · login', () => {
  it('muestra el error debajo de cada campo y no envía si está vacío', async () => {
    const { onLogin, usuario } = renderizar()

    await usuario.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(errorDe('Correo electrónico')).toBe('Ingresa tu correo electrónico')
    expect(errorDe('Contraseña')).toBe('Ingresa tu contraseña')
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('aria-invalid', 'true')
    expect(onLogin).not.toHaveBeenCalled()
  })

  it('quita el error del campo en cuanto el usuario escribe', async () => {
    const { usuario } = renderizar()
    await usuario.click(screen.getByRole('button', { name: 'Ingresar' }))

    await usuario.type(screen.getByLabelText('Correo electrónico'), 'a')

    expect(errorDe('Correo electrónico')).toBeNull()
    expect(errorDe('Contraseña')).toBe('Ingresa tu contraseña')
  })

  it('envía los datos normalizados cuando son válidos', async () => {
    const { onLogin, usuario } = renderizar()

    await usuario.type(screen.getByLabelText('Correo electrónico'), '  Ana@Correo.com ')
    await usuario.type(screen.getByLabelText('Contraseña'), 'secreta1')
    await usuario.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(onLogin).toHaveBeenCalledWith({ email: 'ana@correo.com', password: 'secreta1' })
  })

  it('muestra el error del servidor en español', async () => {
    const { onLogin, usuario } = renderizar()
    onLogin.mockRejectedValueOnce(new Error('Correo o contraseña incorrectos'))

    await usuario.type(screen.getByLabelText('Correo electrónico'), 'ana@correo.com')
    await usuario.type(screen.getByLabelText('Contraseña'), 'mala')
    await usuario.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeInTheDocument()
  })
})

describe('AuthForm · registro', () => {
  it('muestra los errores tipados del esquema compartido en cada campo', async () => {
    const { onRegistro, usuario } = renderizar()
    await usuario.click(screen.getByRole('tab', { name: 'Registrarme' }))

    await usuario.type(screen.getByLabelText('Nombre'), 'A')
    await usuario.type(screen.getByLabelText('Correo electrónico'), 'ana@')
    await usuario.type(screen.getByLabelText('Contraseña'), 'clave1234')
    await usuario.type(screen.getByLabelText('Confirmar contraseña'), 'otra1234')
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(errorDe('Nombre')).toBe('El nombre debe tener al menos 2 caracteres')
    expect(errorDe('Correo electrónico')).toBe('Ingresa un correo electrónico válido')
    expect(errorDe('Contraseña')).toBeNull()
    expect(errorDe('Confirmar contraseña')).toBe('Las contraseñas no coinciden')
    expect(onRegistro).not.toHaveBeenCalled()
  })

  it('pide confirmar el correo y vuelve al login tras registrarse', async () => {
    const { onRegistro, usuario } = renderizar()
    onRegistro.mockResolvedValueOnce(true)
    await usuario.click(screen.getByRole('tab', { name: 'Registrarme' }))

    await usuario.type(screen.getByLabelText('Nombre'), 'Ana')
    await usuario.type(screen.getByLabelText('Correo electrónico'), 'ana@correo.com')
    await usuario.type(screen.getByLabelText('Contraseña'), 'clave1234')
    await usuario.type(screen.getByLabelText('Confirmar contraseña'), 'clave1234')
    await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Te enviamos un correo a ana@correo.com')
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })
})
