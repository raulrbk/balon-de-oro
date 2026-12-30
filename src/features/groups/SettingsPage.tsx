import { useState, type SubmitEvent } from 'react'
import { Navigate } from 'react-router'
import ConfirmButton from '../../shared/ui/ConfirmButton'
import { Alert, Button, ButtonLink, Page, TextField } from '../../shared/ui/controls'
import type { Group, Member } from './api'
import { useOpenGroup } from './groupContext'
import { messageFor, PROBLEM_MESSAGES } from './problems'
import { useGroupAction, useGroupsApi, useInvite } from './queries'

export default function SettingsPage() {
  const { group, me } = useOpenGroup()
  // Solo evita enseñar botones que no funcionarían: quien decide es la base de datos
  if (!me?.isAdmin) return <Navigate to={`/g/${group.id}`} replace />

  const active = group.members.filter((member) => member.isActive)
  const removed = group.members.filter((member) => !member.isActive)
  return (
    <Page>
      <h1 className="text-4xl">Ajustes del grupo</h1>
      <RenameForm group={group} />
      <InviteSettings groupId={group.id} />
      <section className="flex flex-col gap-3">
        <h2 id="personas" className="text-2xl">
          Personas
        </h2>
        <ul aria-labelledby="personas" className="flex flex-col gap-2">
          {active.map((member) => (
            <MemberRow key={member.id} member={member} isMe={member.id === me.id} />
          ))}
        </ul>
      </section>
      {removed.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 id="de-baja" className="text-2xl">
            De baja
          </h2>
          <ul aria-labelledby="de-baja" className="flex flex-col gap-2">
            {removed.map((member) => (
              <RemovedRow key={member.id} member={member} />
            ))}
          </ul>
        </section>
      )}
      <ButtonLink variant="link" to={`/g/${group.id}`}>
        Volver al grupo
      </ButtonLink>
    </Page>
  )
}

function RenameForm({ group }: { group: Group }) {
  const api = useGroupsApi()
  const [name, setName] = useState(group.name)
  const [incomplete, setIncomplete] = useState(false)
  const rename = useGroupAction(api.renameGroup)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    setIncomplete(!name.trim())
    if (name.trim()) rename.mutate([group.id, name.trim()])
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <TextField
        id="grupo"
        label="Nombre del grupo"
        maxLength={40}
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          rename.reset()
        }}
        problem={incomplete}
      />
      <Alert>{incomplete ? PROBLEM_MESSAGES.nameInvalid : messageFor(rename.error)}</Alert>
      <Button type="submit" variant="secondary" disabled={rename.isPending}>
        Guardar nombre
      </Button>
      <p role="status">{rename.isSuccess && 'Nombre guardado'}</p>
    </form>
  )
}

function InviteSettings({ groupId }: { groupId: string }) {
  const api = useGroupsApi()
  const invite = useInvite(groupId)
  const renew = useGroupAction(api.renewInvite)
  const revoke = useGroupAction(api.revokeInvite)
  const busy = renew.isPending || revoke.isPending

  if (!invite.data) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl">Enlace de invitación</h2>
      <p>Si ha llegado a quien no debía, anúlalo o cámbialo por otro.</p>
      <Alert>{messageFor(renew.error ?? revoke.error)}</Alert>
      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          warning="Nadie más podrá entrar con el enlace actual. Quien ya está en el grupo sigue dentro."
          confirmText="Sí, anular"
          busy={busy}
          onConfirm={() => revoke.mutate([groupId])}
        >
          Anular el enlace
        </ConfirmButton>
        <ConfirmButton
          warning="El enlace actual dejará de servir y tendrás que enviar el nuevo."
          confirmText="Sí, cambiar"
          busy={busy}
          onConfirm={() => renew.mutate([groupId])}
        >
          Cambiar por otro
        </ConfirmButton>
      </div>
    </section>
  )
}

function MemberRow({ member, isMe }: { member: Member; isMe: boolean }) {
  const api = useGroupsApi()
  const setAdmin = useGroupAction(api.setAdmin)
  const remove = useGroupAction(api.removeMember)
  const busy = setAdmin.isPending || remove.isPending
  const removal = member.userId
    ? {
        action: 'Expulsar',
        confirm: 'Sí, expulsar',
        warning: `${member.name} dejará de ver el grupo y no podrá volver con el enlace. Podrás readmitir a esta persona.`,
      }
    : {
        action: 'Dar de baja',
        confirm: 'Sí, dar de baja',
        warning: `${member.name} dejará de salir en la plantilla. Su ficha se guarda y podrás readmitirla.`,
      }

  return (
    <li className="flex flex-col gap-3 rounded-control bg-noche p-3">
      <p className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 font-display text-xl font-bold break-words">
          {member.name}
          {isMe && ' (tú)'}
        </span>
        {member.isAdmin && <span>Admin</span>}
      </p>
      <Alert>{messageFor(setAdmin.error ?? remove.error)}</Alert>
      <div className="flex flex-wrap gap-2">
        {member.isAdmin ? (
          <ConfirmButton
            label={`Quitar admin a ${member.name}`}
            warning={
              isMe
                ? 'Dejarás de poder invitar y cambiar los ajustes. Solo otro admin podrá devolvértelo.'
                : `${member.name} dejará de poder invitar y cambiar los ajustes. Seguirá en el grupo.`
            }
            confirmText="Sí, quitar"
            busy={busy}
            onConfirm={() => setAdmin.mutate([member.id, false])}
          >
            Quitar admin
          </ConfirmButton>
        ) : (
          member.userId && (
            <Button
              variant="secondary"
              aria-label={`Hacer admin a ${member.name}`}
              disabled={busy}
              onClick={() => setAdmin.mutate([member.id, true])}
            >
              Hacer admin
            </Button>
          )
        )}
        {!isMe && (
          <ConfirmButton
            label={`${removal.action} a ${member.name}`}
            warning={removal.warning}
            confirmText={removal.confirm}
            busy={busy}
            onConfirm={() => remove.mutate([member.id])}
          >
            {removal.action}
          </ConfirmButton>
        )}
      </div>
    </li>
  )
}

function RemovedRow({ member }: { member: Member }) {
  const api = useGroupsApi()
  const readmit = useGroupAction(api.readmitMember)

  return (
    <li className="flex flex-col gap-3 rounded-control bg-noche p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 font-display text-xl font-bold break-words">{member.name}</span>
        <Button
          variant="secondary"
          aria-label={`Readmitir a ${member.name}`}
          disabled={readmit.isPending}
          onClick={() => readmit.mutate([member.id])}
        >
          Readmitir
        </Button>
      </div>
      <Alert>{messageFor(readmit.error)}</Alert>
    </li>
  )
}
