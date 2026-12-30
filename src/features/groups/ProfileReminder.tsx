import { useState } from 'react'
import { Button, ButtonLink } from '../../shared/ui/controls'
import type { Member } from './api'

const keyFor = (memberId: string) => `balon-de-oro-aviso-ficha:${memberId}`

/** Recuerda completar la ficha. Si se cierra, no vuelve a salir en este móvil */
export default function ProfileReminder({ groupId, me }: { groupId: string; me: Member }) {
  const [closed, setClosed] = useState(() => localStorage.getItem(keyFor(me.id)) !== null)
  const missing = [!me.photoPath && 'tu foto', !me.position && 'tu posición'].filter(Boolean)
  if (closed || missing.length === 0) return null

  function close() {
    localStorage.setItem(keyFor(me.id), 'cerrado')
    setClosed(true)
  }

  return (
    <aside
      aria-label="Completa tu ficha"
      className="flex flex-col gap-3 rounded-control bg-noche p-4"
    >
      <p>A tu carta le falta {missing.join(' y ')}.</p>
      <div className="flex flex-wrap gap-2">
        <ButtonLink variant="primary" to={`/g/${groupId}/fichas/${me.id}`}>
          Completar mi ficha
        </ButtonLink>
        <Button variant="link" onClick={close}>
          Ahora no
        </Button>
      </div>
    </aside>
  )
}
