import { useState } from 'react'
import { Alert, Button, ButtonAnchor } from '../../shared/ui/controls'
import type { Group, Invite } from './api'
import { inviteUrl, whatsAppUrl } from './inviteLinks'
import { messageFor } from './problems'
import { useGroupAction, useGroupsApi, useInvite } from './queries'

const day = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' })

/** Solo para admins: enviar la invitación, o crearla si no hay ninguna viva */
export default function InvitePanel({ group }: { group: Group }) {
  const api = useGroupsApi()
  const invite = useInvite(group.id)
  const create = useGroupAction(api.renewInvite)

  if (invite.data === undefined) return <Alert>{messageFor(invite.error)}</Alert>
  if (invite.data) return <ShareInvite group={group} invite={invite.data} />
  return (
    <section className="flex flex-col gap-3">
      <p>Crea un enlace y envíalo al chat del grupo. Quien lo toque podrá unirse.</p>
      <Alert>{messageFor(create.error)}</Alert>
      <Button
        variant="primary"
        disabled={create.isPending}
        onClick={() => create.mutate([group.id])}
      >
        {create.isPending ? 'Creando…' : 'Crear enlace de invitación'}
      </Button>
    </section>
  )
}

function ShareInvite({ group, invite }: { group: Group; invite: Invite }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')
  const url = inviteUrl(invite.token)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <section className="flex flex-col gap-3">
      {/* Un enlace de verdad, y no abrir una ventana desde código: Safari la bloquearía */}
      <ButtonAnchor
        variant="primary"
        href={whatsAppUrl(group.name, invite.token)}
        target="_blank"
        rel="noreferrer"
      >
        Invitar por WhatsApp
      </ButtonAnchor>
      <Button variant="secondary" onClick={() => void copyLink()}>
        {copy === 'copied' ? 'Enlace copiado' : 'Copiar enlace'}
      </Button>
      {copy === 'failed' && (
        <p className="break-all">Tu navegador no deja copiar. Selecciona el enlace: {url}</p>
      )}
      <p>
        Caduca el {day.format(new Date(invite.expiresAt))}. Quien tenga el enlace puede entrar en el
        grupo.
      </p>
    </section>
  )
}
