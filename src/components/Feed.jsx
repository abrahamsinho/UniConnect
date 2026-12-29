// Muro de noticias de la comunidad. Cualquiera puede leer; comentar y reaccionar pide sesión.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { Empty, ErrorNote, Field, Modal, fmtDate, timeAgo } from './ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { syncBlogs } from '../lib/blogs'
import { SEDES } from '../lib/roles'
import { UNIVERSITY_NAME } from '../config'
import './Feed.css'

const REACTIONS = { like: ['👍', 'Me gusta'], love: ['❤️', 'Me encanta'], party: ['🎉', 'Celebro'], wow: ['😮', 'Me sorprende'] }
const PAGE = 5

const sedeName = (id) => SEDES[id] ?? 'Toda la universidad'
const publishedAt = (iso) =>
  Date.now() - new Date(iso) < 7 * 86400000 ? timeAgo(iso) : fmtDate(iso, { day: 'numeric', month: 'long', year: 'numeric' })

export default function Feed() {
  const { user, profile, isAdmin } = useAuth()
  const { rows: posts, loading, error } = useTable('posts', { order: 'created_at', ascending: false })
  const { rows: reactions } = useTable('post_reactions')
  const { rows: comments } = useTable('post_comments', { order: 'created_at' })
  const [sede, setSede] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [writing, setWriting] = useState(false)
  const [syncError, setSyncError] = useState(null)

  useEffect(() => {
    syncBlogs().catch(() => setSyncError('No se pudieron actualizar las noticias de los blogs.'))
  }, [])

  const withNews = Object.keys(SEDES).filter((id) => posts.some((p) => p.sede_id === id))
  // Al elegir una sede también se ven las noticias generales de la universidad
  const visible = posts.filter((p) => !sede || !p.sede_id || p.sede_id === sede)
  const canModerate = (p) => isAdmin && (profile.nivel === 'superadmin' || p.sede_id === profile.sede_id)
  const pick = (id) => {
    setSede(id)
    setLimit(PAGE)
  }

  return (
    <section className="feed">
      <div className="feed-head">
        <h2 className="row">
          <Icon name="megaphone" size={22} /> Noticias de la comunidad
        </h2>
        {isAdmin && (
          <button className="btn btn-primary btn-sm" onClick={() => setWriting(true)}>
            <Icon name="plus" size={16} /> Publicar
          </button>
        )}
      </div>

      <div className="chips">
        {[['', 'Todas las sedes'], ...withNews.map((id) => [id, SEDES[id]])].map(([id, label]) => (
          <button key={id} className={`chip ${sede === id ? 'on' : ''}`} onClick={() => pick(id)}>
            <Icon name={id ? 'pin' : 'grid'} size={16} /> {label}
          </button>
        ))}
      </div>

      <ErrorNote error={error ?? syncError} />
      {!loading && visible.length === 0 && <Empty>Todavía no hay noticias.</Empty>}
      {visible.slice(0, limit).map((p) => (
        <Post
          key={p.id}
          post={p}
          user={user}
          profile={profile}
          reactions={reactions.filter((r) => r.post_id === p.id)}
          comments={comments.filter((c) => c.post_id === p.id)}
          canModerate={!!user && canModerate(p)}
        />
      ))}
      {visible.length > limit && (
        <button className="btn btn-ghost" onClick={() => setLimit(limit + PAGE)}>
          Ver más noticias
        </button>
      )}
      {writing && <Composer profile={profile} onClose={() => setWriting(false)} />}
    </section>
  )
}

function Post({ post, user, profile, reactions, comments, canModerate }) {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const viewer = useRef(null)
  const long = post.body?.length > 220 || post.body?.split('\n').length > 3
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const mine = reactions.find((r) => r.user_id === user?.id)?.kind

  const run = async (action) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // Una reacción por persona: tocar la misma la quita, tocar otra la cambia
  const react = (kind) =>
    run(async () => {
      if (mine) await api.removeWhere('post_reactions', { post_id: post.id, user_id: user.id })
      if (mine !== kind) await api.insert('post_reactions', { post_id: post.id, user_id: user.id, kind })
    })

  const comment = (e) => {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    run(async () => {
      await api.insert('post_comments', { post_id: post.id, user_id: user.id, author_name: profile.full_name, body })
      setText('')
    })
  }

  return (
    <article className="card post">
      <header className="post-head">
        <span className="avatar">
          <Icon name="pin" size={18} />
        </span>
        <div className="grow">
          <strong>{sedeName(post.sede_id)}</strong>
          <small>
            {post.author_name ?? UNIVERSITY_NAME} · {publishedAt(post.created_at)}
          </small>
        </div>
        {canModerate && (
          <button
            className="icon-btn"
            aria-label="Eliminar publicación"
            onClick={() => confirm('¿Eliminar esta publicación?') && run(() => api.remove('posts', post.id))}
          >
            <Icon name="x" size={18} />
          </button>
        )}
      </header>

      <h3>{post.title}</h3>
      {post.body && <p className={`post-body ${long && !expanded ? 'clamped' : ''}`}>{post.body}</p>}
      {long && (
        <button className="btn-link post-more" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Ver menos' : 'Ver más'}
        </button>
      )}
      {post.image_url && (
        <>
          {/* En el muro va recortada; al tocarla se abre completa */}
          <button className="post-media" onClick={() => viewer.current.showModal()} aria-label={`Ver imagen completa: ${post.title}`}>
            <img src={post.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
            <span>Ver imagen completa</span>
          </button>
          <dialog ref={viewer} className="viewer" onClick={() => viewer.current.close()}>
            <button className="viewer-close" aria-label="Cerrar">
              <Icon name="x" />
            </button>
            <img src={post.image_url} alt={post.title} loading="lazy" referrerPolicy="no-referrer" />
          </dialog>
        </>
      )}
      {post.source_url && (
        <a className="post-source" href={post.source_url} target="_blank" rel="noreferrer">
          Ver publicación original
        </a>
      )}

      <div className="post-actions">
        {Object.entries(REACTIONS).map(([kind, [emoji, label]]) => {
          const n = reactions.filter((r) => r.kind === kind).length
          const content = (
            <>
              {emoji} {n > 0 && <b>{n}</b>}
            </>
          )
          return user ? (
            <button key={kind} className={`react ${mine === kind ? 'on' : ''}`} title={label} aria-label={label} aria-pressed={mine === kind} disabled={busy} onClick={() => react(kind)}>
              {content}
            </button>
          ) : (
            <Link key={kind} to="/" className="react" title={`Inicia sesión para reaccionar: ${label}`} aria-label={label}>
              {content}
            </Link>
          )
        })}
        <button className="react post-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {comments.length} comentario{comments.length === 1 ? '' : 's'}
        </button>
      </div>

      <ErrorNote error={error} />

      {open && (
        <div className="comments">
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <span className="avatar">{c.author_name?.[0] ?? '?'}</span>
              <div className="comment-bubble">
                <strong>{c.author_name}</strong>
                <p>{c.body}</p>
                <small className="muted">{timeAgo(c.created_at)}</small>
              </div>
              {user && (c.user_id === user.id || canModerate) && (
                <button className="icon-btn" aria-label="Eliminar comentario" onClick={() => run(() => api.remove('post_comments', c.id))}>
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
          ))}
          {user ? (
            <form className="comment-form" onSubmit={comment}>
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Escribe un comentario…" aria-label="Escribe un comentario" />
              <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()} aria-label="Enviar">
                <Icon name="send" size={16} />
              </button>
            </form>
          ) : (
            <p className="muted small">
              <Link to="/">Inicia sesión</Link> para comentar.
            </p>
          )}
        </div>
      )}
    </article>
  )
}

function Composer({ profile, onClose }) {
  const [f, setF] = useState({ sede_id: profile.sede_id ?? '', title: '', body: '', image_url: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const global = profile.nivel === 'superadmin'

  const submit = async (e) => {
    e.preventDefault()
    if (f.image_url && !/^https?:\/\//i.test(f.image_url)) return setError('La imagen debe ser un enlace que empiece por https://')
    setBusy(true)
    setError(null)
    try {
      await api.insert('posts', {
        sede_id: f.sede_id || null,
        author_id: profile.id,
        author_name: profile.full_name,
        title: f.title.trim(),
        body: f.body.trim(),
        image_url: f.image_url.trim() || null,
      })
      onClose()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Nueva noticia" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Sede">
          <select value={f.sede_id} onChange={set('sede_id')} disabled={!global}>
            {global && <option value="">Toda la universidad</option>}
            {Object.entries(SEDES).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Título">
          <input required value={f.title} onChange={set('title')} maxLength={160} />
        </Field>
        <Field label="Contenido">
          <textarea required rows={5} value={f.body} onChange={set('body')} maxLength={3000} />
        </Field>
        <Field label="Enlace de una imagen (opcional)">
          <input type="url" value={f.image_url} onChange={set('image_url')} placeholder="https://…" />
        </Field>
        <ErrorNote error={error} />
        <div className="row end">
          <button className="btn btn-primary" disabled={busy}>
            Publicar
          </button>
        </div>
      </form>
    </Modal>
  )
}
