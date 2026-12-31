import { useState, type SubmitEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Alert, Button, ButtonLink, Page, TextField } from '../../shared/ui/controls'
import { useOpenGroup } from '../groups/groupContext'
import { messageFor, PROBLEM_MESSAGES } from '../groups/problems'
import { useGroupAction, useGroupsApi } from '../groups/queries'
import PositionPicker from './PositionPicker'
import type { Position } from './positions'

export default function NewGuestPage() {
  const api = useGroupsApi()
  const navigate = useNavigate()
  const { group, me } = useOpenGroup()
  const [name, setName] = useState('')
  const [position, setPosition] = useState<Position | null>(null)
  const [incomplete, setIncomplete] = useState(false)
  const add = useGroupAction(api.addGuest)

  if (!me?.isAdmin) return <Navigate to={`/g/${group.id}`} replace />

  function submit(event: SubmitEvent) {
    event.preventDefault()
    setIncomplete(!name.trim())
    if (!name.trim()) return
    add.mutate([group.id, name.trim(), position], {
      onSuccess: (id) => void navigate(`/g/${group.id}/fichas/${id}`, { replace: true }),
    })
  }

  return (
    <Page>
      <h1 className="text-4xl">Añadir invitado</h1>
      <p>
        Para quien juega pero no usa la app. Si más adelante quiere entrar, conservará su ficha.
      </p>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          id="nombre"
          label="Nombre"
          maxLength={30}
          value={name}
          onChange={(event) => setName(event.target.value)}
          problem={incomplete}
        />
        <PositionPicker value={position} onChange={setPosition} />
        <Alert>{incomplete ? PROBLEM_MESSAGES.nameInvalid : messageFor(add.error)}</Alert>
        <Button type="submit" variant="primary" disabled={add.isPending}>
          {add.isPending ? 'Añadiendo…' : 'Añadir'}
        </Button>
        <ButtonLink variant="link" to={`/g/${group.id}`}>
          Cancelar
        </ButtonLink>
      </form>
    </Page>
  )
}
