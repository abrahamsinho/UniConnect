// Blogs de las sedes y cómo se convierten sus entradas en noticias.
// Lo usan la app (modo demo) y la función `importar-noticias` (Supabase).

/** Para sumar una sede basta con agregar su blog de Blogger aquí (la clave es el id de la sede). */
export const BLOGS = {
  cerete: { nombre: 'Centro Tutorial Cereté', url: 'https://ctcerete.blogspot.com' },
}

export const feedUrl = (blog, format = 'json') => `${blog.url}/feeds/posts/default?alt=${format}&max-results=8`

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const toText = (html) =>
  html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n[\s]*/g, '\n')
    .trim()

const cut = (text, max) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`)

// Blogger entrega miniaturas de 72 px: se pide la imagen grande
const bigImage = (url) => url.replace(/\/s\d+(-[a-z0-9-]+)?\//i, '/s1600/').replace(/=s\d+(-c)?$/, '=s1600')

export function toPosts(sedeId, blog, data) {
  return (data.feed.entry ?? []).flatMap((e) => {
    const source_url = e.link.find((l) => l.rel === 'alternate')?.href
    if (!source_url) return []
    const html = e.content?.$t ?? e.summary?.$t ?? ''
    const image = e.media$thumbnail?.url ?? html.match(/<img[^>]+src="(https?:[^"]+)"/i)?.[1]
    return {
      sede_id: sedeId,
      author_name: blog.nombre,
      title: cut(toText(e.title.$t).replace(/\s+/g, ' ') || 'Publicación', 160),
      body: cut(toText(html), 500),
      image_url: image ? bigImage(image) : null,
      source_url,
      created_at: new Date(e.published.$t).toISOString(),
    }
  })
}
