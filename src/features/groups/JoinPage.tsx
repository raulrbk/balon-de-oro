import { useState, type SubmitEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Alert, Button, ButtonLink, Page, TextField } from '../../shared/ui/controls'
import { useSession } from '../identity/session'
import { GroupError, messageFor, PROBLEM_MESSAGES } from './problems'
import { useGroupAction, useGroupsApi, useInvitePreview } from './queries'
import QueryState from './QueryState'

function DeadEnd({ title, children }: { title: string; children: string }) {
  return (
    <Page centered>
      <h1 className="text-4xl">{title}</h1>
      <p>{children}</p>
      <ButtonLink variant="primary" to="/">
        Ir al inicio
      </ButtonLink>
    </Page>
  )
}

export default function JoinPage() {
  const { token = '' } = useParams()
  const preview = useInvitePreview(token)

  if (preview.error instanceof GroupError && preview.error.problem === 'inviteInvalid') {
    return (
      <DeadEnd title="Este enlace ya no sirve">
        Puede que haya caducado o que un admin lo haya anulado. Pide uno nuevo a quien te invitó.
      </DeadEnd>
    )
  }
  if (!preview.data) return <QueryState query={preview} />

  const { status, name, groupId } = preview.data
  if (status === 'member' && groupId) return <Navigate to={`/g/${groupId}`} replace />
  if (status === 'removed') {
    return (
      <DeadEnd title="No puedes volver a entrar">
        Un admin te sacó de este grupo. Si crees que es un error, habla con él para que te readmita.
      </DeadEnd>
    )
  }
  return <JoinForm token={token} groupName={name} />
}

function JoinForm({ token, groupName }: { token: string; groupName: string }) {
  const api = useGroupsApi()
  const navigate = useNavigate()
  const session = useSession()
  const [myName, setMyName] = useState((session.status === 'signedIn' && session.name) || '')
  const [incomplete, setIncomplete] = useState(false)
  const join = useGroupAction(api.joinGroup)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const missing = !myName.trim()
    setIncomplete(missing)
    if (missing) return
    join.mutate([token, myName.trim()], {
      onSuccess: (groupId) => void navigate(`/g/${groupId}`, { replace: true }),
    })
  }

  return (
    <Page centered>
      <div className="flex flex-col gap-1">
        <p>Te han invitado a</p>
        <h1 className="text-[44px] leading-none break-words">{groupName}</h1>
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          id="nombre"
          label="Tu nombre"
          autoComplete="name"
          maxLength={30}
          value={myName}
          onChange={(event) => setMyName(event.target.value)}
          problem={incomplete}
        />
        <p>Así te verán tus amigos en el grupo.</p>
        <Alert>{incomplete ? PROBLEM_MESSAGES.nameInvalid : messageFor(join.error)}</Alert>
        {join.error instanceof GroupError && join.error.problem === 'nameTaken' && (
          <p>
            ¿Te habían añadido como invitado? Entonces pide a un admin tu enlace personal:
            conservarás esa ficha.
          </p>
        )}
        <Button type="submit" variant="primary" disabled={join.isPending}>
          {join.isPending ? 'Entrando…' : 'Unirme'}
        </Button>
      </form>
    </Page>
  )
}
