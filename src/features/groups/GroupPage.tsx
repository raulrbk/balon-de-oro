import { ButtonLink, Page } from '../../shared/ui/controls'
import SeasonSummary from '../seasons/SeasonSummary'
import AccountFooter from './AccountFooter'
import { useOpenGroup } from './groupContext'
import InvitePanel from './InvitePanel'
import ProfileReminder from './ProfileReminder'
import Squad from './Squad'

export default function GroupPage() {
  const { group, me } = useOpenGroup()

  return (
    <Page>
      <h1 className="text-4xl break-words">{group.name}</h1>
      <SeasonSummary group={group} isAdmin={me?.isAdmin ?? false} />
      {me && <ProfileReminder groupId={group.id} me={me} />}
      {me?.isAdmin && <InvitePanel group={group} />}
      <Squad group={group} me={me} />
      <div className="flex flex-col gap-2">
        {me?.isAdmin && (
          <>
            <ButtonLink variant="secondary" to={`/g/${group.id}/fichas/nueva`}>
              Añadir invitado
            </ButtonLink>
            <ButtonLink variant="secondary" to={`/g/${group.id}/ajustes`}>
              Ajustes
            </ButtonLink>
          </>
        )}
        <ButtonLink variant="link" to="/grupos/nuevo">
          Crear otro grupo
        </ButtonLink>
      </div>
      <AccountFooter />
    </Page>
  )
}
