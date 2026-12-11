# Tareas Monorepo · Web + Móvil con lógica compartida

Proyecto del **Laboratorio 12 de IS-882 Desarrollo Web**: una app **web** (React + Vite) y una app **móvil** (React Native + Expo) que comparten **el mismo código** de validación, acceso a datos y estado, y se conectan **al mismo backend en Supabase**.

Incluye el caso propuesto de la guía: **login y registro validados con un esquema Zod compartido**, que muestra el error debajo de cada campo tanto en la web como en el móvil.

```
tareas-monorepo/
├── package.json              ← npm workspaces: ["apps/*", "packages/*"]
├── apps/
│   ├── web/                  ← React 19 + Vite        (@app/web)
│   └── mobile/               ← Expo SDK 58            (@app/mobile)
├── packages/
│   ├── shared/               ← @app/shared: lo que comparten web y móvil
│   │   └── src/
│   │       ├── schemas/      ← Zod: tarea.ts, auth.ts (login / registro)
│   │       ├── services/     ← cliente Supabase, CRUD de tareas, autenticación
│   │       ├── hooks/        ← useFormulario, useAuth, useTareas (tiempo real)
│   │       ├── validation.ts ← errores de Zod → { campo: mensaje }
│   │       └── index.ts      ← API pública (único punto de importación)
│   └── database/             ← pruebas de las migraciones y RLS con PGlite
├── supabase/
│   ├── config.jsonc
│   └── migrations/           ← tabla tareas + Row Level Security + Realtime
└── .github/workflows/ci.yml  ← CI/CD
```

## Cómo se comparte la lógica

```
 apps/web  ──┐                         ┌──► Supabase Auth
             ├──► @app/shared ─────────┤
 apps/mobile ┘   (Zod + servicios       └──► Postgres (tabla tareas, RLS, Realtime)
                  + hooks)
```

- Las apps **solo dibujan**. Toda la lógica vive en `@app/shared` y se importa así: `import { registroSchema, useFormulario } from '@app/shared'`.
- `useFormulario(schema, valoresIniciales)` maneja valores, errores por campo y envío. La web lo conecta a `<input>` y el móvil a `<TextInput>`.
- Los servicios **vuelven a validar** con el mismo esquema antes de llamar a Supabase, y la base de datos tiene un `CHECK` con las mismas reglas. Así hay tres barreras con una sola definición.
- Las credenciales se pasan como parámetros a `crearClienteSupabase`, porque Vite usa `import.meta.env.VITE_*` y Expo usa `process.env.EXPO_PUBLIC_*`.

## Requisitos

- Node.js 22 o superior (el proyecto usa la versión de `.nvmrc`).
- Una cuenta gratuita en [supabase.com](https://supabase.com).
- Expo Go en el teléfono, para probar la app móvil.

## 1. Preparar Supabase

1. Crea un proyecto en Supabase y guarda la **contraseña de la base de datos**.
2. Aplica la migración con **una** de estas dos opciones:
   - **CLI (recomendado):**
     ```bash
     npx supabase login
     npx supabase link --project-ref <ID_DEL_PROYECTO>
     npx supabase db push --remote
     ```
   - **Manual:** copia el contenido de `supabase/migrations/20261204000000_crear_tareas.sql` en *SQL Editor* y ejecútalo.
3. En *Project Settings → API* copia la **Project URL** y la clave **pública** (`anon` o `publishable`). Nunca uses la `service_role` en una app.
4. *(Opcional, para pruebas)* En *Authentication → Sign In / Providers → Email* puedes desactivar **Confirm email**. Así el registro inicia sesión de inmediato. Si lo dejas activado, la app avisa que debes confirmar el correo.

## 2. Variables de entorno

```bash
cp apps/web/.env.example apps/web/.env
cp apps/mobile/.env.example apps/mobile/.env
```

Completa la URL y la clave pública en ambos archivos. Los `.env` están en `.gitignore` y nunca se suben. Si falta alguna variable, cada app muestra una pantalla que explica qué configurar.

## 3. Ejecutar

```bash
npm install        # instala y enlaza todos los workspaces
npm run web        # http://localhost:5173
npm run mobile     # escanea el QR con Expo Go
```

Con la misma cuenta abierta en las dos apps, lo que agregas en una **aparece al instante en la otra** gracias a Supabase Realtime.

## Calidad

| Comando | Qué hace |
|---|---|
| `npm run typecheck` | TypeScript estricto en los 4 workspaces |
| `npm run lint` | oxlint sin advertencias |
| `npm test` | Vitest: esquemas, servicios, hooks, formulario web y migraciones con RLS |
| `npm run build` | Build de producción de la web |
| `npm run ci` | Todo lo anterior, igual que en GitHub Actions |

Las pruebas de `packages/database` aplican las **migraciones reales** sobre Postgres en WebAssembly ([PGlite](https://pglite.dev)) y comprueban, sin Docker ni conexión, que un usuario no puede ver, modificar ni crear tareas de otro.

## CI/CD (GitHub Actions)

`.github/workflows/ci.yml` se ejecuta en cada *push* y *pull request*:

1. **Calidad:** `npm ci`, tipos, lint, pruebas y build web.
2. **Móvil:** `expo export` comprueba que Metro empaqueta la app con `@app/shared`.
3. **Desplegar Supabase** (solo en `main` y si todo lo anterior pasó): `supabase link` y `supabase db push --remote` aplican las migraciones nuevas.
4. **Desplegar web en Vercel** (opcional): Supabase no aloja frontends, así que la web se publica en Vercel.

Secretos que hay que crear en *GitHub → Settings → Secrets and variables → Actions*. Si faltan, el paso de despliegue se omite con un aviso y el pipeline no falla:

| Secreto | Dónde se obtiene |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access Tokens |
| `SUPABASE_PROJECT_ID` | El ID de la URL del proyecto (`https://<ID>.supabase.co`) |
| `SUPABASE_DB_PASSWORD` | La contraseña que elegiste al crear el proyecto |
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | *(Opcional)* Vercel → proyecto con *Root Directory* = `apps/web` y las variables `VITE_SUPABASE_*` |

## Decisiones técnicas

- **RLS activado** (la guía lo desactiva para probar rápido). Cada tarea tiene `user_id = auth.uid()` y cuatro políticas limitan el acceso a su dueño.
- **Respuestas validadas con Zod**: si la tabla cambia, el error aparece en el servicio y no como un `undefined` en pantalla.
- **Actualizaciones optimistas** al completar o eliminar, con reversión si el servidor falla.
- **Una sola versión de React (19.3.0)** en todo el monorepo, para evitar el error de "hooks duplicados".
- **Mensajes de Supabase Auth traducidos** al español (`traducirErrorAuth`).
