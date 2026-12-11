-- =====================================================================
-- Tabla de tareas compartida por la app web y la app móvil.
--
-- Diferencia con la guía: la guía desactiva RLS para probar rápido, lo que
-- deja la tabla abierta a cualquiera que tenga la clave pública. Como esta
-- versión ya tiene login/registro, cada tarea pertenece a un usuario y
-- Row Level Security garantiza que solo su dueño pueda verla o modificarla.
-- =====================================================================

create table public.tareas (
  id          uuid primary key default gen_random_uuid(),
  -- Se completa sola con el usuario autenticado que hace el INSERT.
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo      text not null,
  completada  boolean not null default false,
  created_at  timestamptz not null default now(),

  -- Mismas reglas que crearTareaSchema en @app/shared: la base de datos es la última barrera.
  constraint tareas_titulo_longitud check (char_length(btrim(titulo)) between 3 and 120)
);

comment on table public.tareas is 'Tareas de cada usuario (Laboratorio 12: monorepo web + móvil).';

-- La consulta principal es "mis tareas, de la más reciente a la más antigua".
create index tareas_user_id_created_at_idx on public.tareas (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Permisos: solo usuarios autenticados; el rol anónimo no tiene acceso.
-- ---------------------------------------------------------------------
revoke all on table public.tareas from anon;
grant select, insert, update, delete on table public.tareas to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security: cada usuario solo ve y modifica sus propias tareas.
-- (select auth.uid()) se evalúa una vez por consulta y no por fila.
-- ---------------------------------------------------------------------
alter table public.tareas enable row level security;

create policy "Cada usuario ve sus tareas"
  on public.tareas for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Cada usuario crea sus tareas"
  on public.tareas for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Cada usuario actualiza sus tareas"
  on public.tareas for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Cada usuario elimina sus tareas"
  on public.tareas for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- Realtime: lo que se agrega en la web aparece al instante en el móvil.
-- Realtime respeta las políticas RLS de arriba.
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.tareas;
