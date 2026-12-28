import { ButtonLink, Page } from '../../shared/ui/controls'
import AccountFooter from './AccountFooter'
import { useOpenGroup } from './groupContext'
import InvitePanel from './InvitePanel'
import MemberBib from './MemberBib'

export default function GroupPage() {
  const { group, me } = useOpenGroup()
  const members = group.members.filter((member) => member.isActive)

  return (
    <Page>
      <h1 className="text-4xl break-words">{group.name}</h1>
      {me?.isAdmin && <InvitePanel group={group} />}
      <section className="flex flex-col gap-3">
        <h2 id="miembros" className="text-2xl">
          Miembros
        </h2>
        <ul aria-labelledby="miembros" className="flex flex-col gap-2">
          {members.map((member) => (
            <li
              key={member.id}
              className="flex items-center gap-3 rounded-control bg-noche px-3 py-2"
            >
              <MemberBib name={member.name} />
              <span className="min-w-0 flex-1 font-display text-xl font-bold break-words">
                {member.name}
                {member.id === me?.id && ' (tú)'}
              </span>
              {member.isAdmin && <span>Admin</span>}
            </li>
          ))}
        </ul>
      </section>
      <div className="flex flex-col gap-2">
        {me?.isAdmin && (
          <ButtonLink variant="secondary" to={`/g/${group.id}/ajustes`}>
            Ajustes
          </ButtonLink>
        )}
        <ButtonLink variant="link" to="/grupos/nuevo">
          Crear otro grupo
        </ButtonLink>
      </div>
      <AccountFooter />
    </Page>
  )
}
