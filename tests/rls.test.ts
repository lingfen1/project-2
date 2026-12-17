import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { expect, it } from 'vitest'

// Stand in for Supabase's two database roles and auth.uid() inside disposable PostgreSQL.
// All policies, grants and triggers come from this project's actual SQL.
it('enforces owner-only CRUD even when two authenticated users share a database', async () => {
  const db = new PGlite()
  const alice = '11111111-1111-4111-8111-111111111111'
  const bob = '22222222-2222-4222-8222-222222222222'
  const sql = (file: string) => db.exec(readFileSync(file, 'utf8'))
  const asUser = (user: string) => db.exec(`set role authenticated; set request.jwt.claim.sub = '${user}';`)
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated;
    `)
    await sql('supabase/sessions.sql')
    await sql('supabase/sessions.sql')
    await db.exec(
      `insert into auth.users (id,email) values ('${alice}', 'a@example.invalid'), ('${bob}', 'b@example.invalid')`,
    )
    await db.exec('set role anon')
    await expect(db.query('select * from public.sessions')).rejects.toThrow()
    await asUser(alice)
    const insert = (id: string) =>
      db.query(
        `insert into public.sessions (user_id,title,category,duration) values ($1, 'Study', 'History', 45) returning id`,
        [id],
      )
    const created = await insert(alice)
    expect(created.rows).toHaveLength(1)
    await expect(insert(bob)).rejects.toThrow(/row-level security/i)
    expect((await db.query("update public.sessions set title='Edited' returning id")).rows).toHaveLength(1)
    await expect(db.query('update public.sessions set user_id=$1', [bob])).rejects.toThrow(
      /row-level security/i,
    )
    await asUser(bob)
    expect((await db.query('select * from public.sessions')).rows).toHaveLength(0)
    expect((await db.query("update public.sessions set title='Hidden' returning id")).rows).toHaveLength(0)
    expect((await db.query('delete from public.sessions returning id')).rows).toHaveLength(0)
    await insert(bob)
    await asUser(alice)
    expect((await db.query('select title from public.sessions')).rows).toEqual([{ title: 'Edited' }])
    expect((await db.query('delete from public.sessions returning id')).rows).toHaveLength(1)
    await asUser(bob)
    expect((await db.query('select * from public.sessions')).rows).toHaveLength(1)
  } finally {
    await db.close()
  }
}, 30000)
