-- UniConnect: tipos de usuario, sedes y administradores.
-- Ejecutar en el SQL Editor de Supabase DESPUÉS de 001_schema.sql. Se puede ejecutar más de una vez.
-- No cambia la columna `role` existente: la mantiene al día para que las reglas anteriores sigan funcionando.

alter table public.profiles
  add column if not exists tipo text not null default 'estudiante'
    check (tipo in ('estudiante', 'docente', 'personal', 'egresado', 'visitante')),
  add column if not exists sede_id text,
  add column if not exists email text,
  add column if not exists nivel text not null default 'usuario' check (nivel in ('usuario', 'admin', 'superadmin')),
  add column if not exists estado text not null default 'activo' check (estado in ('pendiente', 'activo', 'rechazado'));

-- Sedes permitidas (se vuelve a crear para que se actualice al ejecutar de nuevo)
alter table public.profiles drop constraint if exists profiles_sede_id_check;
alter table public.profiles add constraint profiles_sede_id_check check (sede_id in (
  'san_agustin', 'piedra_bolivar', 'zaragocilla', 'san_pablo', 'la_merced',
  'carmen', 'magangue', 'mompox', 'san_juan', 'cerete', 'lorica'));

-- Los datos del formulario (documento, celular, etc.) van aparte, con acceso restringido
create table if not exists public.profile_datos (
  id uuid primary key references auth.users (id) on delete cascade,
  datos jsonb not null default '{}'
);

-- Perfil de quien hace la consulta (security definer: evita recursión en las políticas)
create or replace function public.mi_perfil()
returns public.profiles language sql stable security definer set search_path = public as
$$ select * from public.profiles where id = auth.uid() $$;

-- Al registrarse: el nivel y el estado los decide la base de datos, nunca el navegador
create or replace function public.completar_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  t text := coalesce(m ->> 'tipo', 'estudiante');
  e text := case when t = 'estudiante' then 'activo' else 'pendiente' end;
begin
  insert into public.profiles (id, full_name, career, tipo, sede_id, email, estado)
  values (new.id, m ->> 'full_name', m ->> 'career', t, m ->> 'sede_id', new.email, e)
  on conflict (id) do update
    set tipo = excluded.tipo, sede_id = excluded.sede_id, email = excluded.email, estado = excluded.estado;
  insert into public.profile_datos (id, datos)
  values (new.id, coalesce(m -> 'datos', '{}'::jsonb))
  on conflict (id) do nothing;
  return new;
end $$;

-- El nombre empieza por "zz" para que corra después de cualquier trigger de 001
drop trigger if exists zz_uniconnect_perfil on auth.users;
create trigger zz_uniconnect_perfil after insert on auth.users
  for each row execute function public.completar_perfil();

-- Nadie puede subirse de nivel ni aprobarse a sí mismo
create or replace function public.proteger_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  yo public.profiles := public.mi_perfil();
begin
  if tg_op = 'UPDATE'
     and auth.uid() is not null  -- sin sesión = SQL Editor
     and (new.nivel, new.estado, new.tipo, new.sede_id, new.role)
         is distinct from (old.nivel, old.estado, old.tipo, old.sede_id, old.role)
  then
    if old.id = auth.uid() then
      raise exception 'No puedes cambiar tus propios permisos';
    elsif yo.nivel = 'superadmin' and yo.estado = 'activo' then
      null;
    elsif yo.nivel = 'admin' and yo.estado = 'activo' and old.nivel = 'usuario' and old.sede_id = yo.sede_id
          and (new.nivel, new.tipo, new.sede_id) is not distinct from (old.nivel, old.tipo, old.sede_id)
    then
      null;
    else
      raise exception 'No tienes permiso para cambiar este usuario';
    end if;
  end if;

  -- `role` se deriva siempre de lo anterior
  if new.estado = 'activo' and (new.nivel in ('admin', 'superadmin') or new.tipo = 'personal') then
    new.role := 'staff';
  else
    new.role := 'student';
  end if;
  return new;
end $$;

drop trigger if exists zz_proteger_perfil on public.profiles;
create trigger zz_proteger_perfil before insert or update on public.profiles
  for each row execute function public.proteger_perfil();

-- Reglas de acceso (RLS)
alter table public.profiles enable row level security;
alter table public.profile_datos enable row level security;

drop policy if exists "ver mi perfil o los de mi sede" on public.profiles;
create policy "ver mi perfil o los de mi sede" on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or ((public.mi_perfil()).estado = 'activo' and (
      (public.mi_perfil()).nivel = 'superadmin'
      or ((public.mi_perfil()).nivel = 'admin' and sede_id = (public.mi_perfil()).sede_id)
    ))
  );

drop policy if exists "admins gestionan usuarios" on public.profiles;
create policy "admins gestionan usuarios" on public.profiles for update to authenticated
  using ((public.mi_perfil()).estado = 'activo' and (
    (public.mi_perfil()).nivel = 'superadmin'
    or ((public.mi_perfil()).nivel = 'admin' and sede_id = (public.mi_perfil()).sede_id)
  ));

drop policy if exists "ver datos propios o de mi sede" on public.profile_datos;
create policy "ver datos propios o de mi sede" on public.profile_datos for select to authenticated
  using (
    id = auth.uid()
    or ((public.mi_perfil()).estado = 'activo' and (
      (public.mi_perfil()).nivel = 'superadmin'
      or ((public.mi_perfil()).nivel = 'admin'
          and exists (select 1 from public.profiles p where p.id = profile_datos.id and p.sede_id = (public.mi_perfil()).sede_id))
    ))
  );

grant select on public.profile_datos to authenticated;

-- SUPER ADMIN: primero regístrate en la app y luego ejecuta esto con tu correo
-- update public.profiles set nivel = 'superadmin', estado = 'activo'
-- where id = (select id from auth.users where email = 'atrujillob@unicartagena.edu.co');
