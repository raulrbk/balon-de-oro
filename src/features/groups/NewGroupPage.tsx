import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { Alert, Button, ButtonLink, Page, TextField } from '../../shared/ui/controls'
import { useSession } from '../identity/session'
import { messageFor, PROBLEM_MESSAGES } from './problems'
import { useGroupAction, useGroupsApi } from './queries'

export default function NewGroupPage() {
  const api = useGroupsApi()
  const navigate = useNavigate()
  const session = useSession()
  const [name, setName] = useState('')
  const [myName, setMyName] = useState((session.status === 'signedIn' && session.name) || '')
  const [incomplete, setIncomplete] = useState(false)
  const create = useGroupAction(api.createGroup)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const missing = !name.trim() || !myName.trim()
    setIncomplete(missing)
    if (missing) return
    create.mutate([name.trim(), myName.trim()], {
      onSuccess: (id) => void navigate(`/g/${id}`, { replace: true }),
    })
  }

  return (
    <Page>
      <h1 className="text-4xl">Crear un grupo</h1>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          id="grupo"
          label="Nombre del grupo"
          placeholder="Los del jueves"
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
          problem={incomplete && !name.trim()}
        />
        <TextField
          id="nombre"
          label="Tu nombre"
          autoComplete="name"
          maxLength={30}
          value={myName}
          onChange={(event) => setMyName(event.target.value)}
          problem={incomplete && !myName.trim()}
        />
        <p>Así te verán tus amigos. Serás admin del grupo.</p>
        <Alert>{incomplete ? PROBLEM_MESSAGES.nameInvalid : messageFor(create.error)}</Alert>
        <Button type="submit" variant="primary" disabled={create.isPending}>
          {create.isPending ? 'Creando…' : 'Crear grupo'}
        </Button>
        <ButtonLink variant="link" to="/">
          Cancelar
        </ButtonLink>
      </form>
    </Page>
  )
}
