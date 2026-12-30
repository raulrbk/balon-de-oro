import { useState, type SubmitEvent } from 'react'
import { useParams } from 'react-router'
import { Alert, Button, ButtonLink, Page, TextField } from '../../shared/ui/controls'
import PlayerCard from '../../shared/ui/PlayerCard'
import type { Member } from '../groups/api'
import { useOpenGroup } from '../groups/groupContext'
import { messageFor, PROBLEM_MESSAGES } from '../groups/problems'
import { useGroupAction, useGroupsApi, usePhotoLinks } from '../groups/queries'
import GuestInvite from './GuestInvite'
import PhotoEditor from './PhotoEditor'
import PositionPicker from './PositionPicker'
import { POSITION_NAMES } from './positions'

export default function PlayerPage() {
  const { playerId } = useParams()
  const { group, me } = useOpenGroup()
  const links = usePhotoLinks(group.members.filter((member) => member.isActive))
  const player = group.members.find((member) => member.id === playerId)

  const back = (
    <ButtonLink variant="link" to={`/g/${group.id}`}>
      Volver al grupo
    </ButtonLink>
  )
  if (!player) {
    return (
      <Page centered>
        <h1 className="text-4xl">Esta ficha no existe</h1>
        <p>Puede que el enlace esté mal copiado.</p>
        {back}
      </Page>
    )
  }

  const photoUrl = player.photoPath ? links[player.photoPath] : undefined
  const canEdit = me?.isAdmin || (player.isActive && player.id === me?.id)
  return (
    <Page>
      <h1 className="text-4xl break-words">{player.name}</h1>
      {canEdit ? (
        <EditPlayer
          key={player.id}
          groupId={group.id}
          player={player}
          isMe={player.id === me?.id}
          photoUrl={photoUrl}
        />
      ) : (
        <>
          <PlayerCard
            name={player.name}
            position={player.position ? POSITION_NAMES[player.position].short : undefined}
            photoUrl={photoUrl}
            className="mx-auto w-56"
          />
          <p className="text-center">
            {player.position ? POSITION_NAMES[player.position].name : 'Sin posición'}
          </p>
        </>
      )}
      {me?.isAdmin && player.isActive && !player.userId && (
        <GuestInvite group={group} player={player} />
      )}
      {back}
    </Page>
  )
}

interface EditProps {
  groupId: string
  player: Member
  isMe: boolean
  photoUrl: string | undefined
}

function EditPlayer({ groupId, player, isMe, photoUrl }: EditProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const api = useGroupsApi()
  const [name, setName] = useState(player.name)
  const [position, setPosition] = useState(player.position)
  const [incomplete, setIncomplete] = useState(false)
  const save = useGroupAction(api.updatePlayer)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    setIncomplete(!name.trim())
    if (name.trim()) save.mutate([player.id, name.trim(), position])
  }

  return (
    <>
      <PlayerCard
        name={name}
        position={position ? POSITION_NAMES[position].short : undefined}
        photoUrl={preview ?? photoUrl}
        className="mx-auto w-56"
      />
      <PhotoEditor
        groupId={groupId}
        player={player}
        canAdd={player.isActive && (isMe || !player.userId)}
        onPreview={setPreview}
      />
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          id="nombre"
          label="Nombre"
          maxLength={30}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            save.reset()
          }}
          problem={incomplete}
        />
        <PositionPicker
          value={position}
          onChange={(next) => {
            setPosition(next)
            save.reset()
          }}
        />
        <Alert>{incomplete ? PROBLEM_MESSAGES.nameInvalid : messageFor(save.error)}</Alert>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
        <p role="status">{save.isSuccess && 'Ficha guardada'}</p>
      </form>
    </>
  )
}
