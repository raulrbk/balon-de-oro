import { useEffect } from 'react'
import { Outlet, useParams } from 'react-router'
import { ButtonLink, Page } from '../../shared/ui/controls'
import { useSession } from '../identity/session'
import type { GroupContext } from './groupContext'
import GroupSwitcher from './GroupSwitcher'
import { saveLastGroup } from './lastGroup'
import { useGroup } from './queries'
import QueryState from './QueryState'

/** Carga el grupo de la dirección y lo pasa a la pantalla que toque */
export default function GroupLayout() {
  const { groupId = '' } = useParams()
  const session = useSession()
  const query = useGroup(groupId)
  const openId = query.data?.id

  useEffect(() => {
    if (openId) saveLastGroup(openId)
  }, [openId])

  if (query.data === undefined) return <QueryState query={query} />
  if (query.data === null) {
    return (
      <Page centered>
        <h1 className="text-4xl">No puedes ver este grupo</h1>
        <p>No existe o no estás en él. Si te han invitado, pide un enlace nuevo a un admin.</p>
        <ButtonLink variant="primary" to="/">
          Ir al inicio
        </ButtonLink>
      </Page>
    )
  }

  const group = query.data
  const me = group.members.find(
    (member) => session.status === 'signedIn' && member.userId === session.userId,
  )
  return (
    <>
      <header className="empty:hidden mx-auto flex w-full max-w-md gap-3 px-4 pt-4">
        <GroupSwitcher groupId={group.id} />
      </header>
      {/* `key`: al cambiar de grupo no se arrastra nada a medio escribir del anterior */}
      <Outlet key={group.id} context={{ group, me } satisfies GroupContext} />
    </>
  )
}
