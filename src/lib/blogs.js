// Actualiza las noticias desde los blogs en MODO DEMO.
// Blogger no permite fetch() desde otra página (sin CORS), pero sí JSONP.
// Con Supabase esto lo hace la función programada `importar-noticias`.
import { BLOGS, feedUrl, toPosts } from '../../supabase/functions/_shared/noticias'
import { isDemo } from './api'
import { importPosts } from './demoStore'

const jsonp = (url) =>
  new Promise((resolve, reject) => {
    const name = `blogger_${crypto.randomUUID().replaceAll('-', '')}`
    const script = document.createElement('script')
    const done = (settle, value) => {
      clearTimeout(timer)
      script.remove()
      window[name] = () => {} // una respuesta tardía no debe fallar
      settle(value)
    }
    const timer = setTimeout(() => done(reject, new Error('El blog no respondió')), 10000)
    window[name] = (data) => done(resolve, data)
    script.onerror = () => done(reject, new Error('No se pudo leer el blog'))
    script.src = `${url}&callback=${name}`
    document.head.append(script)
  })

const EVERY = 10 * 60 * 1000
let last = 0
let pending = null

export function syncBlogs() {
  if (!isDemo || (!pending && Date.now() - last < EVERY)) return Promise.resolve()
  pending ??= Promise.all(
    Object.entries(BLOGS).map(async ([sede, blog]) =>
      importPosts(toPosts(sede, blog, await jsonp(feedUrl(blog, 'json-in-script')))),
    ),
  )
    .then(() => {
      last = Date.now()
    })
    .finally(() => {
      pending = null
    })
  return pending
}
