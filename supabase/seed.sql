-- ════════════════════════════════════════════════════════════════════════
-- UniConnect – Datos iniciales. Ejecútalo DESPUÉS de 001_schema.sql.
-- Cambia las coordenadas por las de tu campus (centro de ejemplo: 4.6382, -74.0841).
-- ════════════════════════════════════════════════════════════════════════

insert into public.places (id, name, type, lat, lng, description) values
  ('pl-biblio', 'Biblioteca Central',               'biblioteca',  4.6386, -74.0847, 'Préstamo de libros, salas de estudio y cubículos. Lun–Sáb 7:00–20:00.'),
  ('pl-cafe',   'Cafetería Principal',              'comida',      4.6376, -74.0838, 'Almuerzos, desayunos y snacks. Pico de 12:00 a 13:30.'),
  ('pl-b1',     'Bloque A – Ingenierías',           'academico',   4.6391, -74.0836, 'Salones A101–A410, sala de profesores de ingeniería.'),
  ('pl-b2',     'Bloque B – Ciencias Básicas',      'academico',   4.6384, -74.0830, 'Salones B101–B305, auditorio menor.'),
  ('pl-lab',    'Laboratorio de Sistemas Digitales','laboratorio', 4.6393, -74.0843, 'FPGAs, osciloscopios y bancos de prueba. Préstamo con carné.'),
  ('pl-sala',   'Sala de Cómputo 2',                'laboratorio', 4.6388, -74.0840, '40 equipos, acceso libre fuera de clase.'),
  ('pl-bien',   'Bienestar Universitario',          'servicios',   4.6379, -74.0851, 'Psicología, salud, apoyo financiero y actividades.'),
  ('pl-reg',    'Registro y Admisiones',            'servicios',   4.6373, -74.0845, 'Certificados, matrícula y carnés.'),
  ('pl-cancha', 'Coliseo y Canchas',                'deporte',     4.6370, -74.0829, 'Fútbol, baloncesto, gimnasio. Reservas en Bienestar.'),
  ('pl-tienda', 'Tienda / Papelería',               'comida',      4.6380, -74.0835, 'Fotocopias, impresiones y café.');

insert into public.queues (id, position, name, prefix, place_id, service_minutes) values
  ('q-cafe',   1, 'Cafetería – Almuerzo',   'C', 'pl-cafe',   2.5),
  ('q-biblio', 2, 'Biblioteca – Préstamos', 'B', 'pl-biblio', 4),
  ('q-cub',    3, 'Biblioteca – Cubículos', 'S', 'pl-biblio', 3);

insert into public.events (user_id, title, date, type) values
  (null, 'Semana de parciales (2.º corte)', now() + interval '5 days',  'institucional'),
  (null, 'Festivo – no hay clases',         now() + interval '12 days', 'festivo');

insert into public.alerts (title, body, category, starts_at, place_id) values
  ('Feria de prácticas profesionales', 'Más de 30 empresas buscando practicantes de ingeniería. Lleva tu hoja de vida.', 'academico', now() + interval '2 days', 'pl-b2'),
  ('Torneo relámpago de fútbol 5', 'Inscripciones abiertas en Bienestar hasta el viernes.', 'deportivo', now() + interval '4 days', 'pl-cancha'),
  ('Jornada de salud mental', 'Talleres de manejo del estrés antes de parciales.', 'bienestar', now() + interval '3 days', 'pl-bien'),
  ('Concierto de la banda institucional', 'Entrada libre con carné.', 'cultural', now() + interval '6 days', 'pl-cancha');

insert into public.study_groups (name, subject, description, place, meets_at, capacity, owner_id) values
  ('Parcial de Probabilidad', 'Probabilidad y Estadística', 'Distribuciones binomial, Poisson y normal.', 'Biblioteca – sala 3', now() + interval '2 days', 8, null),
  ('AFD, AFN y expresiones regulares', 'Teoría de Autómatas', 'Conversión AFN→AFD y minimización.', 'Bloque A – A-301', now() + interval '1 day', 6, null),
  ('Pandas desde cero', 'Ciencia de Datos', 'Limpieza de datos y gráficas con un dataset del campus.', 'Sala de Cómputo 2', now() + interval '4 days', 12, null);

insert into public.reports (user_id, title, description, category, place_id) values
  (null, 'Fuga en lavamanos', 'Baño del segundo piso, lavamanos izquierdo gotea.', 'agua', 'pl-b2'),
  (null, 'Wi-Fi caído en biblioteca', 'No conecta la red del campus en el segundo piso.', 'tecnologia', 'pl-biblio');

-- ── Histórico simulado de turnos (14 días) para la página de estadísticas ──
-- Simula una cola M/M/1: llegadas exponenciales con tasa λ(hora) y atención exponencial.
do $$
declare
  q record; d int; t timestamptz; fin timestamptz; libre timestamptz;
  lam numeric; n int; x numeric; llamado timestamptz; atendido timestamptz; h int;
begin
  for d in 1..14 loop
    continue when extract(isodow from current_date - d) = 7; -- domingos cerrado
    for q in select * from public.queues loop
      t := (current_date - d) + time '07:00';
      fin := (current_date - d) + case when q.id = 'q-cafe' then time '15:00' else time '19:00' end;
      libre := t; n := 0;
      loop
        h := extract(hour from t);
        lam := case q.id
                 when 'q-cafe'   then case when h in (12,13) then 0.34 when h in (11,14) then 0.18 else 0.06 end
                 when 'q-biblio' then case when h between 10 and 12 or h between 15 and 17 then 0.12 else 0.04 end
                 else case when h between 9 and 16 then 0.09 else 0.03 end
               end;
        t := t + make_interval(secs => -ln(1 - random()) / lam * 60);
        exit when t >= fin;
        n := n + 1; x := random();
        if x < 0.04 then
          insert into public.tickets (queue_id, number, status, created_at) values (q.id, n, 'cancelado', t);
        else
          llamado := greatest(t, libre);
          if x < 0.09 then
            insert into public.tickets (queue_id, number, status, created_at, called_at)
            values (q.id, n, 'ausente', t, llamado);
            libre := llamado + interval '1 minute';
          else
            atendido := llamado + make_interval(secs => greatest(30, -ln(1 - random()) * q.service_minutes * 60));
            insert into public.tickets (queue_id, number, status, created_at, called_at, served_at)
            values (q.id, n, 'atendido', t, llamado, atendido);
            libre := atendido;
          end if;
        end if;
      end loop;
    end loop;
  end loop;
end $$;

-- ── Para convertir tu usuario en personal del campus (cafetería, biblioteca, mantenimiento): ──
-- update public.profiles set role = 'staff' where id = (select id from auth.users where email = 'tu-correo@universidad.edu');
