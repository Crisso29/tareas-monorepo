import { crearTareaSchema, type Tarea } from '@app/shared'
import { useFormulario } from '@app/shared'
import type { FormEvent } from 'react'

import { Campo } from './Campo'

export interface TareasPanelProps {
  nombre: string
  tareas: Tarea[]
  pendientes: number
  cargando: boolean
  error: string | null
  onAgregar: (titulo: string) => Promise<void>
  onAlternar: (tarea: Tarea) => Promise<void>
  onEliminar: (id: string) => Promise<void>
  onCerrarSesion: () => void
}

const NUEVA_TAREA = { titulo: '' }

export function TareasPanel(props: TareasPanelProps) {
  const form = useFormulario(crearTareaSchema, NUEVA_TAREA)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await form.enviar(({ titulo }) => props.onAgregar(titulo))
    if (ok) form.reiniciar()
  }

  return (
    <section className="tarjeta" aria-labelledby="tareas-titulo">
      <header className="encabezado">
        <div>
          <h1 id="tareas-titulo">Mis Tareas (Web)</h1>
          <p className="subtitulo">
            Hola, {props.nombre} · {props.pendientes} pendiente{props.pendientes === 1 ? '' : 's'}
          </p>
        </div>
        <button type="button" className="secundario" onClick={props.onCerrarSesion}>
          Cerrar sesión
        </button>
      </header>

      <form className="nueva-tarea" onSubmit={(e) => void enviar(e)} noValidate>
        <Campo
          etiqueta="Nueva tarea"
          placeholder="¿Qué tienes que hacer?"
          valor={form.valores.titulo}
          onCambio={(v) => form.cambiar('titulo', v)}
          error={form.errores.titulo ?? form.errorGeneral ?? undefined}
        />
        <button type="submit" className="primario" disabled={form.enviando}>
          Agregar
        </button>
      </form>

      {props.error && (
        <p className="error-general" role="alert">
          {props.error}
        </p>
      )}

      {props.cargando ? (
        <p className="vacio">Cargando tareas…</p>
      ) : props.tareas.length === 0 ? (
        <p className="vacio">Aún no tienes tareas. ¡Agrega la primera!</p>
      ) : (
        <ul className="lista">
          {props.tareas.map((tarea) => (
            <li key={tarea.id} className={tarea.completada ? 'hecha' : ''}>
              <label>
                <input
                  type="checkbox"
                  checked={tarea.completada}
                  onChange={() => void props.onAlternar(tarea)}
                />
                <span>{tarea.titulo}</span>
              </label>
              <button
                type="button"
                className="eliminar"
                aria-label={`Eliminar «${tarea.titulo}»`}
                onClick={() => void props.onEliminar(tarea.id)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
