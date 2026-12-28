-- ════════════════════════════════════════════════════════════════════════
-- UniConnect – Esquema de base de datos (PostgreSQL / Supabase)
-- Ejecuta este archivo completo en: Supabase → SQL Editor → New query → Run
-- ════════════════════════════════════════════════════════════════════════


-- ── Perfiles (1:1 con auth.users) ───────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text not null default '',
  career      text,
  role        text not null default 'student' check (role in ('student', 'staff', 'admin')),
  created_at  timestamptz not null default now()
);

-- Crea el perfil automáticamente al registrarse
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, career)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'career');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin'))
$$;

-- ── Mapa del campus ─────────────────────────────────────────────────────
create table public.places (
  id          text primary key,
  name        text not null,
  type        text not null check (type in ('academico','biblioteca','comida','servicios','deporte','laboratorio')),
  lat         double precision not null,
  lng         double precision not null,
  description text
);

-- ── Horario y calendario ────────────────────────────────────────────────
create table public.courses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  code        text,
  room        text,
  day         smallint not null check (day between 0 and 6),
  start_time  time not null,
  end_time    time not null,
  color       text default '#2f5d8a',
  created_at  timestamptz not null default now(),
  check (end_time > start_time)
);

create table public.events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid default auth.uid() references auth.users on delete cascade, -- null = evento institucional
  title       text not null,
  date        timestamptz not null,
  type        text not null check (type in ('parcial','entrega','festivo','institucional')),
  created_at  timestamptz not null default now()
);

-- ── Grupos de estudio ───────────────────────────────────────────────────
create table public.study_groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  subject     text not null,
  description text,
  place       text,
  meets_at    timestamptz not null,
  capacity    int not null default 8 check (capacity between 2 and 50),
  owner_id    uuid default auth.uid() references auth.users on delete set null,
  created_at  timestamptz not null default now()
);

create table public.group_members (
  group_id    uuid references public.study_groups on delete cascade,
  user_id     uuid default auth.uid() references auth.users on delete cascade,
  joined_at   timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- No permitir unirse a un grupo lleno
create function public.check_group_capacity() returns trigger language plpgsql as $$
begin
  if (select count(*) from group_members where group_id = new.group_id)
     >= (select capacity from study_groups where id = new.group_id) then
    raise exception 'El grupo está lleno';
  end if;
  return new;
end $$;
create trigger group_capacity before insert on public.group_members
  for each row execute function public.check_group_capacity();

-- ── Reportes de instalaciones ───────────────────────────────────────────
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid default auth.uid() references auth.users on delete set null,
  title       text not null,
  description text not null,
  category    text not null check (category in ('electrico','agua','mobiliario','tecnologia','aseo','seguridad','otro')),
  place_id    text references public.places,
  status      text not null default 'abierto'
              check (status in ('abierto','en_revision','en_progreso','resuelto','rechazado')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── Alertas ─────────────────────────────────────────────────────────────
create table public.alerts (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null,
  category    text not null check (category in ('academico','cultural','deportivo','bienestar','urgente')),
  starts_at   timestamptz not null,
  place_id    text references public.places,
  created_by  uuid default auth.uid() references auth.users on delete set null,
  created_at  timestamptz not null default now()
);

-- ── Turnos virtuales ────────────────────────────────────────────────────
create table public.queues (
  id              text primary key,
  position        int not null default 1,
  name            text not null,
  prefix          text not null,
  place_id        text references public.places,
  service_minutes numeric not null default 3,
  is_open         boolean not null default true
);

create table public.tickets (
  id          uuid primary key default gen_random_uuid(),
  queue_id    text not null references public.queues on delete cascade,
  user_id     uuid references auth.users on delete set null,
  number      int not null,
  status      text not null default 'esperando'
              check (status in ('esperando','llamado','atendido','cancelado','ausente')),
  created_at  timestamptz not null default now(),
  called_at   timestamptz,
  served_at   timestamptz
);
create index tickets_queue_day on public.tickets (queue_id, created_at);
-- Un usuario sólo puede tener un turno activo por fila
create unique index one_active_ticket on public.tickets (queue_id, user_id)
  where status in ('esperando', 'llamado');

-- ════════════════════════════════════════════════════════════════════════
-- AUTÓMATAS FINITOS: las transiciones de estado válidas se guardan en una tabla
-- (función δ) y un trigger rechaza cualquier cambio que no esté en ella.
-- ════════════════════════════════════════════════════════════════════════
create table public.state_transitions (
  machine     text not null,   -- 'ticket' | 'report'
  from_state  text not null,
  action      text not null,
  to_state    text not null,
  primary key (machine, from_state, action)
);

insert into public.state_transitions values
  ('ticket', 'esperando',   'llamar',         'llamado'),
  ('ticket', 'esperando',   'cancelar',       'cancelado'),
  ('ticket', 'llamado',     'atender',        'atendido'),
  ('ticket', 'llamado',     'marcar_ausente', 'ausente'),
  ('ticket', 'llamado',     'cancelar',       'cancelado'),
  ('report', 'abierto',     'revisar',        'en_revision'),
  ('report', 'abierto',     'rechazar',       'rechazado'),
  ('report', 'en_revision', 'asignar',        'en_progreso'),
  ('report', 'en_revision', 'rechazar',       'rechazado'),
  ('report', 'en_progreso', 'resolver',       'resuelto'),
  ('report', 'en_progreso', 'devolver',       'en_revision'),
  ('report', 'resuelto',    'reabrir',        'abierto');

create function public.delta(p_machine text, p_state text, p_action text) returns text
language plpgsql stable as $$
declare v text;
begin
  select to_state into v from state_transitions
   where machine = p_machine and from_state = p_state and action = p_action;
  if v is null then
    raise exception 'Transición inválida: δ(%, %) no está definida para %', p_state, p_action, p_machine;
  end if;
  return v;
end $$;

-- Trigger de seguridad: cualquier UPDATE de estado debe existir en la tabla δ
create function public.enforce_transition() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status and not exists (
    select 1 from state_transitions
     where machine = tg_argv[0] and from_state = old.status and to_state = new.status
  ) then
    raise exception 'Transición inválida % → % (%)', old.status, new.status, tg_argv[0];
  end if;
  if tg_argv[0] = 'report' then new.updated_at := now(); end if;
  return new;
end $$;

create trigger tickets_fsm before update on public.tickets
  for each row execute function public.enforce_transition('ticket');
create trigger reports_fsm before update on public.reports
  for each row execute function public.enforce_transition('report');

-- ════════════════════════════════════════════════════════════════════════
-- FUNCIONES RPC (las llama la app con supabase.rpc)
-- ════════════════════════════════════════════════════════════════════════

-- Tomar turno: numeración consecutiva por fila y por día
create function public.take_ticket(p_queue_id text) returns public.tickets
language plpgsql security definer set search_path = public as $$
declare
  q queues;
  t tickets;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión'; end if;
  select * into q from queues where id = p_queue_id for update; -- bloquea para evitar números repetidos
  if not found or not q.is_open then raise exception 'La fila está cerrada'; end if;
  if exists (select 1 from tickets where queue_id = p_queue_id and user_id = auth.uid()
             and status in ('esperando','llamado')) then
    raise exception 'Ya tienes un turno activo en esta fila';
  end if;
  insert into tickets (queue_id, user_id, number)
  values (p_queue_id, auth.uid(),
          coalesce((select max(number) from tickets
                     where queue_id = p_queue_id and created_at >= date_trunc('day', now())), 0) + 1)
  returning * into t;
  return t;
end $$;

-- Personal: cierra el turno llamado y llama al siguiente
create function public.call_next(p_queue_id text) returns public.tickets
language plpgsql security definer set search_path = public as $$
declare t tickets;
begin
  if not is_staff() then raise exception 'Sólo el personal puede llamar turnos'; end if;
  update tickets set status = delta('ticket', status, 'atender'), served_at = now()
   where queue_id = p_queue_id and status = 'llamado';
  update tickets set status = delta('ticket', status, 'llamar'), called_at = now()
   where id = (select id from tickets where queue_id = p_queue_id and status = 'esperando'
               order by created_at limit 1 for update skip locked)
  returning * into t;
  return t;
end $$;

-- Aplicar una acción a un turno (el dueño sólo puede cancelar; el personal, todo)
create function public.ticket_action(p_ticket_id uuid, p_action text) returns public.tickets
language plpgsql security definer set search_path = public as $$
declare t tickets;
begin
  select * into t from tickets where id = p_ticket_id for update;
  if not found then raise exception 'Turno no encontrado'; end if;
  if not (is_staff() or (t.user_id = auth.uid() and p_action = 'cancelar')) then
    raise exception 'No tienes permiso para esta acción';
  end if;
  update tickets set
    status    = delta('ticket', status, p_action),
    called_at = case when p_action = 'llamar' then now() else called_at end,
    served_at = case when p_action = 'atender' then now() else served_at end
  where id = p_ticket_id returning * into t;
  return t;
end $$;

-- Personal: cambiar estado de un reporte
create function public.report_action(p_report_id uuid, p_action text) returns public.reports
language plpgsql security definer set search_path = public as $$
declare r reports;
begin
  if not is_staff() then raise exception 'Sólo el personal de mantenimiento puede cambiar el estado'; end if;
  update reports set status = delta('report', status, p_action)
   where id = p_report_id returning * into r;
  if not found then raise exception 'Reporte no encontrado'; end if;
  return r;
end $$;

-- ════════════════════════════════════════════════════════════════════════
-- SEGURIDAD: Row Level Security
-- ════════════════════════════════════════════════════════════════════════
alter table public.profiles          enable row level security;
alter table public.places            enable row level security;
alter table public.courses           enable row level security;
alter table public.events            enable row level security;
alter table public.study_groups      enable row level security;
alter table public.group_members     enable row level security;
alter table public.reports           enable row level security;
alter table public.alerts            enable row level security;
alter table public.queues            enable row level security;
alter table public.tickets           enable row level security;
alter table public.state_transitions enable row level security;

-- Perfiles: cada quien ve y edita el suyo (sin poder cambiarse el rol)
create policy "perfil propio" on public.profiles for select using (id = auth.uid() or is_staff());
create policy "editar perfil" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));

-- Catálogos: lectura para usuarios autenticados, escritura para el personal
create policy "leer lugares" on public.places for select to authenticated using (true);
create policy "staff lugares" on public.places for all using (is_staff()) with check (is_staff());
create policy "leer filas" on public.queues for select to authenticated using (true);
create policy "staff filas" on public.queues for update using (is_staff()) with check (is_staff());
create policy "leer transiciones" on public.state_transitions for select to authenticated using (true);

-- Horario: sólo el dueño
create policy "mis clases" on public.courses for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Calendario: propios + institucionales; el personal publica institucionales
create policy "ver eventos" on public.events for select using (user_id = auth.uid() or user_id is null);
create policy "crear eventos" on public.events for insert with check (user_id = auth.uid() or (user_id is null and is_staff()));
create policy "borrar eventos" on public.events for delete using (user_id = auth.uid() or (user_id is null and is_staff()));

-- Grupos
create policy "ver grupos" on public.study_groups for select to authenticated using (true);
create policy "crear grupo" on public.study_groups for insert with check (owner_id = auth.uid());
create policy "editar grupo" on public.study_groups for update using (owner_id = auth.uid());
create policy "borrar grupo" on public.study_groups for delete using (owner_id = auth.uid() or is_staff());
create policy "ver miembros" on public.group_members for select to authenticated using (true);
create policy "unirse" on public.group_members for insert with check (user_id = auth.uid());
create policy "salirse" on public.group_members for delete using (user_id = auth.uid());

-- Reportes: todos ven (transparencia), cada quien crea los suyos; los estados sólo vía report_action
create policy "ver reportes" on public.reports for select to authenticated using (true);
create policy "crear reporte" on public.reports for insert with check (user_id = auth.uid() and status = 'abierto');

-- Alertas: todos leen, el personal publica
create policy "ver alertas" on public.alerts for select to authenticated using (true);
create policy "publicar alertas" on public.alerts for insert with check (is_staff());
create policy "borrar alertas" on public.alerts for delete using (is_staff());

-- Turnos: todos ven la fila (para contar posiciones); se crean/modifican sólo con las RPC
create policy "ver turnos" on public.tickets for select to authenticated using (true);

-- ════════════════════════════════════════════════════════════════════════
-- TIEMPO REAL: estas tablas emiten cambios a la app al instante
-- ════════════════════════════════════════════════════════════════════════
alter publication supabase_realtime add table
  public.tickets, public.queues, public.alerts, public.reports,
  public.study_groups, public.group_members, public.courses, public.events;

-- ════════════════════════════════════════════════════════════════════════
-- VISTA PARA CIENCIA DE DATOS: tiempos de espera listos para analizar
-- ════════════════════════════════════════════════════════════════════════
create view public.ticket_metrics with (security_invoker = true) as
select
  t.id, t.queue_id, q.name as queue_name, t.status,
  t.created_at,
  extract(isodow from t.created_at)::int          as weekday,
  extract(hour from t.created_at at time zone 'America/Bogota')::int as hour,
  extract(epoch from (t.called_at - t.created_at)) / 60 as wait_min,
  extract(epoch from (t.served_at - t.called_at)) / 60  as service_min
from public.tickets t join public.queues q on q.id = t.queue_id;
