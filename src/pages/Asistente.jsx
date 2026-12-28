import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'
import { supabase, isDemo } from '../lib/api'
import { askLocal } from '../lib/assistantLocal'
import { fmtTime } from '../components/ui'

const now = () => new Date().toISOString()

const SUGGESTIONS = [
  '¿Qué tengo mañana?',
  '¿Cuánto se demora la cafetería?',
  '¿Cuándo es mi próximo parcial?',
  '¿Dónde queda el laboratorio de sistemas digitales?',
  'Grupos de autómatas',
  '¿Qué eventos hay esta semana?',
]

export default function Asistente() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([
    { role: 'assistant', at: now(), content: '¡Hola! Soy tu asistente UniConnect. Conozco tu horario, las filas, los eventos y el mapa del campus. ¿En qué te ayudo?' },
  ])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [mode, setMode] = useState(isDemo ? 'local' : 'ia')
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, thinking])

  const send = async (text) => {
    const q = text.trim()
    if (!q || thinking) return
    const next = [...messages, { role: 'user', content: q, at: now() }]
    setMessages(next)
    setInput('')
    setThinking(true)
    let answer
    try {
      if (mode === 'ia') {
        const { data, error } = await supabase.functions.invoke('asistente', {
          body: { messages: next.slice(1).map(({ role, content }) => ({ role, content })) },
        })
        if (error) throw error
        answer = data.reply
      } else {
        answer = await askLocal(q, user?.id)
      }
    } catch {
      // Si la función de IA no está desplegada o falla, caemos al asistente local
      setMode('local')
      answer = await askLocal(q, user?.id)
    }
    setMessages((m) => [...m, { role: 'assistant', content: answer, at: now() }])
    setThinking(false)
  }

  return (
    <>
      <PageHeader
        title="Asistente Virtual"
        subtitle={mode === 'ia' ? 'Tu asistente siempre disponible, con IA' : 'Tu asistente siempre disponible (modo sin IA)'}
      />
      <div className="card chat">
        <div className="chat-log">
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              {m.role === 'assistant' && (
                <span className="bot">
                  <Icon name="bot" />
                </span>
              )}
              <div className="bubble">
                {m.content}
                <small>{fmtTime(m.at)}</small>
              </div>
            </div>
          ))}
          {thinking && <div className="bubble typing">Pensando…</div>}
          <div ref={endRef} />
        </div>
        {messages.length <= 2 && (
          <div className="chips chat-suggest">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe tu pregunta…" aria-label="Pregunta" />
          <button className="btn btn-primary" disabled={!input.trim() || thinking} aria-label="Enviar">
            <Icon name="send" size={18} />
          </button>
        </form>
      </div>
    </>
  )
}
