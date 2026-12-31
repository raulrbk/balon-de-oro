import { Alert, Button } from '../../shared/ui/controls'
import type { Group, Member } from '../groups/api'
import { playerInviteUrl } from '../groups/inviteLinks'
import { messageFor } from '../groups/problems'
import { useGroupAction, useGroupsApi, usePlayerInvite } from '../groups/queries'
import ShareLink from '../groups/ShareLink'

/** Solo para admins: dar su ficha a un invitado que ahora quiere cuenta */
export default function GuestInvite({ group, player }: { group: Group; player: Member }) {
  const api = useGroupsApi()
  const invite = usePlayerInvite(player.id)
  const create = useGroupAction(api.renewPlayerInvite)

  if (invite.data === undefined) return <Alert>{messageFor(invite.error)}</Alert>
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl">Enlace personal</h2>
      {invite.data ? (
        <ShareLink
          action={`Invitar a ${player.name}`}
          message={`${player.name}, esta es tu ficha de ${group.name} en Balón de Oro:`}
          url={playerInviteUrl(invite.data.token)}
          expiresAt={invite.data.expiresAt}
          note="Mándalo solo a esta persona: quien lo use primero se queda con la ficha."
        />
      ) : (
        <>
          <p>
            Si {player.name} quiere usar la app, mándale un enlace y conservará esta ficha con todo
            su historial.
          </p>
          <Alert>{messageFor(create.error)}</Alert>
          <Button
            variant="secondary"
            disabled={create.isPending}
            onClick={() => create.mutate([player.id])}
          >
            {create.isPending ? 'Creando…' : 'Crear enlace personal'}
          </Button>
        </>
      )}
    </section>
  )
}
