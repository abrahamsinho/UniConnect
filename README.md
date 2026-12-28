# UniConnect – Ecosistema universitario inteligente

PWA (web + app instalable en el celular) hecha con **React + Vite** y base de datos en la nube **Supabase (PostgreSQL)**.

## Módulos
Horario y calendario · Turnos virtuales (cafetería/biblioteca) · Grupos de estudio · Mapa del campus · Asistente académico (IA) · Alertas · Reportes de instalaciones · Estadísticas.

## Probar ya (modo demo, sin configurar nada)
```bash
npm install
npm run dev
```
Abre http://localhost:5173. Los datos de ejemplo se guardan en el navegador. En la barra lateral puedes activar "Ver como personal" para ver los paneles de cafetería/biblioteca/mantenimiento.

## Conectar la base de datos en la nube
1. Crea un proyecto gratis en https://supabase.com
2. SQL Editor: ejecuta `supabase/migrations/001_schema.sql` y luego `supabase/seed.sql`.
3. Copia `.env.example` a `.env` y pega URL y anon key.
4. Para ser personal del campus: `update public.profiles set role='staff' where id=(select id from auth.users where email='tu@correo');`
5. (Opcional) IA real: `supabase functions deploy asistente` y `supabase secrets set ANTHROPIC_API_KEY=...`

## Publicar
`npm run build` y sube `dist/` a Vercel o Netlify (añade las variables de `.env`). Al abrirla en el celular: "Añadir a pantalla de inicio".

## Dónde está cada materia
| Materia | Dónde se ve |
|---|---|
| Bases de datos en la nube | `supabase/migrations/001_schema.sql`: tablas, RLS, triggers, RPC, vista `ticket_metrics`, tiempo real |
| Teoría de Autómatas | `src/lib/automata.js` y tabla `state_transitions`: AFD de turnos y reportes; clasificador de intenciones del asistente |
| Probabilidad y Estadística | `src/lib/stats.js`, página Estadísticas: media, σ, percentiles, Poisson, cola M/M/1 |
| Ciencia de Datos | Histórico simulado, vista `ticket_metrics`, exportar CSV |
| Desarrollo de aplicaciones | PWA responsive, auth, tiempo real |
| Sistemas Digitales | Autómatas como máquinas de estados finitas (FSM) |

Configura el nombre y coordenadas de tu campus en `src/config.js`.
