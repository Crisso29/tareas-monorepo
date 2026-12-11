import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PGlite, type Transaction } from '@electric-sql/pglite';

/**
 * Aplica las migraciones REALES de supabase/migrations sobre Postgres (PGlite)
 * y comprueba que Row Level Security aísla los datos de cada usuario.
 * Así un error en el SQL o en una política se detecta en CI, antes del despliegue.
 */
const RAIZ = join(import.meta.dirname, '..', '..', '..');
const CARPETA_MIGRACIONES = join(RAIZ, 'supabase', 'migrations');

const ANA = '11111111-1111-4111-8111-111111111111';
const BETO = '22222222-2222-4222-8222-222222222222';

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(readFileSync(join(import.meta.dirname, 'supabase-stub.sql'), 'utf8'));
  for (const archivo of readdirSync(CARPETA_MIGRACIONES).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(CARPETA_MIGRACIONES, archivo), 'utf8'));
  }
  await db.query('insert into auth.users (id) values ($1), ($2)', [ANA, BETO]);
});

afterEach(async () => {
  await db.close();
});

/** Ejecuta `fn` como lo haría una petición de la app con la sesión de `userId`. */
function comoUsuario<T>(userId: string | null, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    return fn(tx);
  });
}

const crearTarea = (userId: string, titulo: string) =>
  comoUsuario(userId, (tx) =>
    tx.query<{ id: string; user_id: string }>('insert into public.tareas (titulo) values ($1) returning id, user_id', [
      titulo,
    ]),
  );

describe('tabla public.tareas', () => {
  it('asigna automáticamente la tarea al usuario autenticado', async () => {
    const { rows } = await crearTarea(ANA, 'Estudiar monorepos');
    expect(rows[0]?.user_id).toBe(ANA);
  });

  it.each(['ab', '   ab   ', 'x'.repeat(121)])('rechaza el título %j (mismas reglas que Zod)', async (titulo) => {
    await expect(crearTarea(ANA, titulo)).rejects.toThrow(/tareas_titulo_longitud/);
  });

  it('está publicada para Realtime', async () => {
    const { rows } = await db.query(
      `select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'tareas'`,
    );
    expect(rows).toHaveLength(1);
  });
});

describe('Row Level Security', () => {
  it('cada usuario solo ve sus propias tareas', async () => {
    await crearTarea(ANA, 'Tarea de Ana');
    await crearTarea(BETO, 'Tarea de Beto');

    const deAna = await comoUsuario(ANA, (tx) => tx.query<{ titulo: string }>('select titulo from public.tareas'));
    expect(deAna.rows.map((r) => r.titulo)).toEqual(['Tarea de Ana']);
  });

  it('un usuario no puede modificar ni borrar tareas ajenas', async () => {
    const { rows } = await crearTarea(ANA, 'Tarea de Ana');
    const id = rows[0]?.id;

    const actualizada = await comoUsuario(BETO, (tx) =>
      tx.query('update public.tareas set completada = true where id = $1', [id]),
    );
    const borrada = await comoUsuario(BETO, (tx) => tx.query('delete from public.tareas where id = $1', [id]));

    expect(actualizada.affectedRows).toBe(0);
    expect(borrada.affectedRows).toBe(0);
  });

  it('un usuario no puede crear tareas a nombre de otro', async () => {
    await expect(
      comoUsuario(BETO, (tx) => tx.query('insert into public.tareas (titulo, user_id) values ($1, $2)', ['Suplantar', ANA])),
    ).rejects.toThrow(/row-level security/);
  });

  it('el dueño sí puede completar y borrar su tarea', async () => {
    const { rows } = await crearTarea(ANA, 'Tarea de Ana');
    const id = rows[0]?.id;

    const actualizada = await comoUsuario(ANA, (tx) =>
      tx.query('update public.tareas set completada = true where id = $1', [id]),
    );
    const borrada = await comoUsuario(ANA, (tx) => tx.query('delete from public.tareas where id = $1', [id]));

    expect(actualizada.affectedRows).toBe(1);
    expect(borrada.affectedRows).toBe(1);
  });

  it('un visitante sin sesión (anon) no tiene acceso a la tabla', async () => {
    await expect(comoUsuario(null, (tx) => tx.query('select * from public.tareas'))).rejects.toThrow(
      /permission denied/,
    );
  });
});
