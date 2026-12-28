// Edge Function del asistente con IA. Despliegue:
//   supabase functions deploy asistente
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { messages } = await req.json()
    // Usa el token del usuario para que RLS limite los datos a lo que él puede ver
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization')! } },
    })
    const [courses, events, alerts, places, queues] = await Promise.all([
      sb.from('courses').select('name,room,day,start_time,end_time'),
      sb.from('events').select('title,date,type').gte('date', new Date().toISOString()).order('date').limit(10),
      sb.from('alerts').select('title,body,starts_at').gte('starts_at', new Date().toISOString()).order('starts_at').limit(10),
      sb.from('places').select('name,description'),
      sb.from('queues').select('name,service_minutes,is_open'),
    ])
    const context = JSON.stringify({ ahora: new Date().toISOString(), horario: courses.data, fechas: events.data, alertas: alerts.data, lugares: places.data, filas: queues.data })

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 600,
        system: `Eres el asistente académico de UniConnect. Responde en español, breve y claro, usando SOLO estos datos del estudiante y del campus: ${context}. Si no tienes el dato, dilo.`,
        messages,
      }),
    })
    const data = await r.json()
    return new Response(JSON.stringify({ reply: data.content?.[0]?.text ?? 'No pude responder.' }), { headers: { ...cors, 'content-type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: cors })
  }
})
