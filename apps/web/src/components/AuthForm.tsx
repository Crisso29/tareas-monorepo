import {
  loginSchema,
  registroSchema,
  useFormulario,
  type LoginData,
  type RegistroData,
} from '@app/shared'
import { useState, type FormEvent } from 'react'

import { Campo } from './Campo'

type Modo = 'login' | 'registro'

export interface AuthFormProps {
  onLogin: (datos: LoginData) => Promise<void>
  /** Devuelve true si Supabase pide confirmar el correo. */
  onRegistro: (datos: RegistroData) => Promise<boolean>
}

/**
 * TAREA DEL LABORATORIO: formulario de login/registro.
 * Usa loginSchema y registroSchema de @app/shared (los mismos que el móvil)
 * y muestra el error tipado debajo de cada campo.
 */
export function AuthForm({ onLogin, onRegistro }: AuthFormProps) {
  const [modo, setModo] = useState<Modo>('login')
  const [aviso, setAviso] = useState<string | null>(null)

  return (
    <section className="tarjeta auth" aria-labelledby="auth-titulo">
      <h1 id="auth-titulo">{modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</h1>

      <div className="pestanas" role="tablist">
        {(['login', 'registro'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m}
            className={modo === m ? 'activa' : ''}
            onClick={() => {
              setModo(m)
              setAviso(null)
            }}
          >
            {m === 'login' ? 'Ingresar' : 'Registrarme'}
          </button>
        ))}
      </div>

      {aviso && (
        <p className="aviso" role="status">
          {aviso}
        </p>
      )}

      {modo === 'login' ? (
        <LoginForm onLogin={onLogin} />
      ) : (
        <RegistroForm
          onRegistro={async (datos) => {
            const necesitaConfirmacion = await onRegistro(datos)
            if (necesitaConfirmacion) {
              setAviso(`Te enviamos un correo a ${datos.email}. Confírmalo y luego inicia sesión.`)
              setModo('login')
            }
          }}
        />
      )}
    </section>
  )
}

const LOGIN_INICIAL = { email: '', password: '' }

function LoginForm({ onLogin }: Pick<AuthFormProps, 'onLogin'>) {
  const form = useFormulario(loginSchema, LOGIN_INICIAL)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    void form.enviar(onLogin)
  }

  return (
    <form onSubmit={enviar} noValidate>
      <Campo
        etiqueta="Correo electrónico"
        type="email"
        autoComplete="email"
        valor={form.valores.email}
        onCambio={(v) => form.cambiar('email', v)}
        error={form.errores.email}
      />
      <Campo
        etiqueta="Contraseña"
        type="password"
        autoComplete="current-password"
        valor={form.valores.password}
        onCambio={(v) => form.cambiar('password', v)}
        error={form.errores.password}
      />
      {form.errorGeneral && (
        <p className="error-general" role="alert">
          {form.errorGeneral}
        </p>
      )}
      <button type="submit" className="primario" disabled={form.enviando}>
        {form.enviando ? 'Ingresando…' : 'Ingresar'}
      </button>
    </form>
  )
}

const REGISTRO_INICIAL = { nombre: '', email: '', password: '', confirmarPassword: '' }

function RegistroForm({ onRegistro }: { onRegistro: (datos: RegistroData) => Promise<void> }) {
  const form = useFormulario(registroSchema, REGISTRO_INICIAL)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    void form.enviar(onRegistro)
  }

  return (
    <form onSubmit={enviar} noValidate>
      <Campo
        etiqueta="Nombre"
        autoComplete="name"
        valor={form.valores.nombre}
        onCambio={(v) => form.cambiar('nombre', v)}
        error={form.errores.nombre}
      />
      <Campo
        etiqueta="Correo electrónico"
        type="email"
        autoComplete="email"
        valor={form.valores.email}
        onCambio={(v) => form.cambiar('email', v)}
        error={form.errores.email}
      />
      <Campo
        etiqueta="Contraseña"
        type="password"
        autoComplete="new-password"
        valor={form.valores.password}
        onCambio={(v) => form.cambiar('password', v)}
        error={form.errores.password}
      />
      <Campo
        etiqueta="Confirmar contraseña"
        type="password"
        autoComplete="new-password"
        valor={form.valores.confirmarPassword}
        onCambio={(v) => form.cambiar('confirmarPassword', v)}
        error={form.errores.confirmarPassword}
      />
      {form.errorGeneral && (
        <p className="error-general" role="alert">
          {form.errorGeneral}
        </p>
      )}
      <button type="submit" className="primario" disabled={form.enviando}>
        {form.enviando ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>
    </form>
  )
}
