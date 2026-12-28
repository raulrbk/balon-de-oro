import { Navigate } from 'react-router'
import { ButtonLink, Page } from '../../shared/ui/controls'
import AccountFooter from './AccountFooter'
import { useGroups } from './queries'
import QueryState from './QueryState'

export default function HomePage() {
  const groups = useGroups()
  if (!groups.data) return <QueryState query={groups} />

  const [first] = groups.data
  if (first) return <Navigate to={`/g/${first.id}`} replace />

  return (
    <Page>
      <h1 className="text-4xl">Aún no estás en ningún grupo</h1>
      <p>Si tus amigos ya tienen uno, toca el enlace de invitación que te manden por WhatsApp.</p>
      <p>Si lo organizas tú, créalo e invítalos después.</p>
      <ButtonLink variant="primary" to="/grupos/nuevo">
        Crear un grupo
      </ButtonLink>
      <AccountFooter />
    </Page>
  )
}
