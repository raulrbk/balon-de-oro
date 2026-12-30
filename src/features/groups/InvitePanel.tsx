import { Alert, Button } from '../../shared/ui/controls'
import type { Group } from './api'
import { inviteUrl } from './inviteLinks'
import { messageFor } from './problems'
import { useGroupAction, useGroupsApi, useInvite } from './queries'
import ShareLink from './ShareLink'

/** Solo para admins: enviar la invitación, o crearla si no hay ninguna viva */
export default function InvitePanel({ group }: { group: Group }) {
  const api = useGroupsApi()
  const invite = useInvite(group.id)
  const create = useGroupAction(api.renewInvite)

  if (invite.data === undefined) return <Alert>{messageFor(invite.error)}</Alert>
  if (invite.data) {
    return (
      <ShareLink
        action="Invitar por WhatsApp"
        message={`Únete a ${group.name} en Balón de Oro:`}
        url={inviteUrl(invite.data.token)}
        expiresAt={invite.data.expiresAt}
        note="Quien tenga el enlace puede entrar en el grupo."
      />
    )
  }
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
