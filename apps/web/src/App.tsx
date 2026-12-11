import { cerrarSesion, iniciarSesion, registrarUsuario, useAuth, useTareas } from '@app/shared'

import { AuthForm } from './components/AuthForm'
import { TareasPanel } from './components/TareasPanel'
import { problemasDeConfig, supabase } from './lib/supabase'

export function App() {
  const { usuario, nombre, cargando } = useAuth(supabase)
  const tareas = useTareas(supabase, usuario?.id ?? null)

  if (!supabase) return <ConfigFaltante problemas={problemasDeConfig} />
  if (cargando) return <p className="vacio">Cargando…</p>
  const cliente = supabase

  return (
    <main className="contenedor">
      {usuario ? (
        <TareasPanel
          nombre={nombre}
          tareas={tareas.tareas}
          pendientes={tareas.pendientes}
          cargando={tareas.cargando}
          error={tareas.error}
          onAgregar={tareas.agregar}
          onAlternar={tareas.alternar}
          onEliminar={tareas.eliminar}
          onCerrarSesion={() => void cerrarSesion(cliente)}
        />
      ) : (
        <AuthForm
          onLogin={(datos) => iniciarSesion(cliente, datos)}
          onRegistro={async (datos) => (await registrarUsuario(cliente, datos)).necesitaConfirmacion}
        />
      )}
    </main>
  )
}

function ConfigFaltante({ problemas }: { problemas: string[] }) {
  return (
    <main className="contenedor">
      <section className="tarjeta">
        <h1>Falta configurar Supabase</h1>
        <p>
          Copia <code>apps/web/.env.example</code> como <code>apps/web/.env</code>, completa tus credenciales y
          reinicia <code>npm run web</code>.
        </p>
        <ul>
          {problemas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>
    </main>
  )
}

export default App
