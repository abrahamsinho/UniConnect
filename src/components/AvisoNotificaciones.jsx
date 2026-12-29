// Invita a activar las notificaciones (el navegador sólo deja pedir el permiso al tocar un botón).
import { useState } from 'react'
import Icon from './Icon'

export default function AvisoNotificaciones() {
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))
  if (perm !== 'default') return null

  return (
    <div className="card row between wrap">
      <span className="row">
        <Icon name="bell" /> Activa las notificaciones para enterarte de las publicaciones nuevas.
      </span>
      <button className="btn btn-primary btn-sm" onClick={async () => setPerm(await Notification.requestPermission())}>
        Activar
      </button>
    </div>
  )
}
