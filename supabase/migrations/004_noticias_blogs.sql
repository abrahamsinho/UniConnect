-- UniConnect: noticias importadas de los blogs de las sedes.
-- Ejecutar DESPUÉS de 003_comunidad.sql. Se puede ejecutar más de una vez.

-- Cada entrada de un blog entra una sola vez
create unique index if not exists posts_source_url_unico on public.posts (source_url);

-- Si un admin borra una noticia importada, no debe volver a aparecer
create table if not exists public.posts_ocultos (source_url text primary key);
alter table public.posts_ocultos enable row level security;  -- sin políticas: sólo la función y el SQL Editor

create or replace function public.recordar_noticia_borrada()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.source_url is not null then
    insert into public.posts_ocultos values (old.source_url) on conflict do nothing;
  end if;
  return old;
end $$;

drop trigger if exists recordar_borrada on public.posts;
create trigger recordar_borrada after delete on public.posts
  for each row execute function public.recordar_noticia_borrada();

-- IMPORTACIÓN CADA HORA: despliega la función `importar-noticias`, cambia los dos valores y ejecuta.
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule('importar-noticias', '0 * * * *', $cron$
--   select net.http_post(
--     url := 'https://TU-PROYECTO.supabase.co/functions/v1/importar-noticias',
--     headers := '{"Authorization": "Bearer TU_ANON_KEY"}'::jsonb
--   );
-- $cron$);
