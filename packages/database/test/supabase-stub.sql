-- Imitación mínima de lo que Supabase ya trae creado en cada proyecto,
-- para poder aplicar las migraciones reales sobre un Postgres local (PGlite).
create role anon nologin;
create role authenticated nologin;

create schema auth;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;

create table auth.users (id uuid primary key);

-- En Supabase, auth.uid() lee el "sub" del JWT de la petición.
create function auth.uid() returns uuid
  language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create publication supabase_realtime;
