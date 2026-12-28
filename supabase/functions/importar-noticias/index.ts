// Trae las entradas nuevas de los blogs de las sedes a la tabla `posts`.
// Desplegar:  supabase functions deploy importar-noticias
// Se programa cada hora con el SQL que está al final de migrations/004_noticias_blogs.sql
import { createClient } from 'npm:@supabase/supabase-js@2'
import { BLOGS, feedUrl, toPosts } from '../_shared/noticias.js'

Deno.serve(async () => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: hidden, error } = await db.from('posts_ocultos').select('source_url')
  if (error) return Response.json({ error: error.message }, { status: 500 })
  const skip = new Set(hidden.map((h) => h.source_url))

  const result: Record<string, number | string> = {}
  for (const [sede, blog] of Object.entries(BLOGS)) {
    // si un blog falla, los demás se importan igual
    try {
      const res = await fetch(feedUrl(blog))
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const posts = toPosts(sede, blog, await res.json()).filter((p) => !skip.has(p.source_url))
      const { error } = await db.from('posts').upsert(posts, { onConflict: 'source_url' })
      if (error) throw new Error(error.message)
      result[sede] = posts.length
    } catch (e) {
      result[sede] = (e as Error).message
    }
  }
  return Response.json(result)
})
