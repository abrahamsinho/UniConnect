-- UniConnect: muro de noticias por sede, con comentarios y reacciones.
-- Ejecutar en el SQL Editor de Supabase DESPUÉS de 002_usuarios.sql. Se puede ejecutar más de una vez.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  sede_id text,  -- null = toda la universidad
  author_id uuid references auth.users (id) on delete set null,
  author_name text,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 3000),
  image_url text check (image_url ~* '^https?://'),
  source_url text check (source_url ~* '^https?://'),
  created_at timestamptz not null default now()
);

create table if not exists public.post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('like', 'love', 'party', 'wow')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

-- El nombre del autor lo pone la base de datos: nadie puede firmar como otra persona
create or replace function public.firmar_publicacion()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  yo public.profiles := public.mi_perfil();
begin
  if auth.uid() is not null then  -- sin sesión = SQL Editor
    if tg_table_name = 'posts' then
      new.author_id := auth.uid();
    else
      new.user_id := auth.uid();
    end if;
    new.author_name := yo.full_name;
    new.created_at := now();
  end if;
  return new;
end $$;

drop trigger if exists firmar_post on public.posts;
create trigger firmar_post before insert on public.posts for each row execute function public.firmar_publicacion();
drop trigger if exists firmar_comentario on public.post_comments;
create trigger firmar_comentario before insert on public.post_comments for each row execute function public.firmar_publicacion();

-- ¿Puedo publicar o moderar en esta sede?
create or replace function public.administra_sede(sede text)
returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select p.estado = 'activo' and (p.nivel = 'superadmin' or (p.nivel = 'admin' and p.sede_id = sede))
                    from public.profiles p where p.id = auth.uid()), false) $$;

alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_comments enable row level security;

grant select on public.posts, public.post_reactions, public.post_comments, public.places to anon;
grant select, insert, delete on public.posts, public.post_reactions, public.post_comments to authenticated;

-- Lectura pública (también sin sesión)
drop policy if exists "leer noticias" on public.posts;
create policy "leer noticias" on public.posts for select using (true);
drop policy if exists "leer reacciones" on public.post_reactions;
create policy "leer reacciones" on public.post_reactions for select using (true);
drop policy if exists "leer comentarios" on public.post_comments;
create policy "leer comentarios" on public.post_comments for select using (true);
drop policy if exists "lugares publicos" on public.places;
create policy "lugares publicos" on public.places for select to anon using (true);

drop policy if exists "publicar noticias" on public.posts;
create policy "publicar noticias" on public.posts for insert to authenticated with check (public.administra_sede(sede_id));
drop policy if exists "borrar noticias" on public.posts;
create policy "borrar noticias" on public.posts for delete to authenticated using (public.administra_sede(sede_id));

drop policy if exists "reaccionar" on public.post_reactions;
create policy "reaccionar" on public.post_reactions for insert to authenticated
  with check (user_id = auth.uid() and (public.mi_perfil()).estado = 'activo');
drop policy if exists "quitar reaccion" on public.post_reactions;
create policy "quitar reaccion" on public.post_reactions for delete to authenticated using (user_id = auth.uid());

drop policy if exists "comentar" on public.post_comments;
create policy "comentar" on public.post_comments for insert to authenticated
  with check (user_id = auth.uid() and (public.mi_perfil()).estado = 'activo');
drop policy if exists "borrar comentario" on public.post_comments;
create policy "borrar comentario" on public.post_comments for delete to authenticated
  using (user_id = auth.uid() or public.administra_sede((select sede_id from public.posts where id = post_id)));

-- Tiempo real
do $$
declare t text;
begin
  foreach t in array array['posts', 'post_reactions', 'post_comments'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
