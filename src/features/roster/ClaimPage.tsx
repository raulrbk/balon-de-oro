import { useNavigate, useParams } from 'react-router'
import { Alert, Button, ButtonLink, Page } from '../../shared/ui/controls'
import PlayerCard from '../../shared/ui/PlayerCard'
import { GroupError, messageFor } from '../groups/problems'
import { useGroupAction, useGroupsApi, usePlayerInvitePreview } from '../groups/queries'
import QueryState from '../groups/QueryState'
import { POSITION_NAMES } from './positions'

/** A donde lleva el enlace personal de un invitado */
export default function ClaimPage() {
  const { token = '' } = useParams()
  const api = useGroupsApi()
  const navigate = useNavigate()
  const preview = usePlayerInvitePreview(token)
  const claim = useGroupAction(api.claimPlayer)

  if (preview.error instanceof GroupError && preview.error.problem === 'inviteInvalid') {
    return (
      <Page centered>
        <h1 className="text-4xl">Este enlace ya no sirve</h1>
        <p>Sirve una sola vez y caduca a los 7 días. Pide uno nuevo a quien te lo mandó.</p>
        <ButtonLink variant="primary" to="/">
          Ir al inicio
        </ButtonLink>
      </Page>
    )
  }
  if (!preview.data) return <QueryState query={preview} />

  const { groupName, playerName, position, replaces, ownPhoto } = preview.data
  return (
    <Page centered>
      <div className="flex flex-col gap-1">
        <p>En {groupName} te guardan esta ficha</p>
        <h1 className="text-[44px] leading-none break-words">{playerName}</h1>
      </div>
      <PlayerCard
        name={playerName}
        position={position ? POSITION_NAMES[position].short : undefined}
        className="mx-auto w-48"
      />
      {replaces && (
        <p>
          Ya estás en el grupo con otra ficha. Al aceptar, se cambia por esta y la otra se borra.
        </p>
      )}
      <Alert>{messageFor(claim.error)}</Alert>
      <Button
        variant="primary"
        disabled={claim.isPending}
        onClick={() =>
          claim.mutate([token, ownPhoto], {
            onSuccess: (groupId) => void navigate(`/g/${groupId}`, { replace: true }),
          })
        }
      >
        {claim.isPending ? 'Un momento…' : 'Es mía'}
      </Button>
      <ButtonLink variant="link" to="/">
        No soy esta persona
      </ButtonLink>
    </Page>
  )
}
