import { Alert, ButtonLink, Page } from '../../shared/ui/controls'
import { useOpenGroup } from '../groups/groupContext'
import { messageFor } from '../groups/problems'
import { useGroupAction, useGroupsApi } from '../groups/queries'
import PointsTable from './PointsTable'
import { dayText, openSeason } from './season'
import StartSeason from './StartSeason'

export default function SeasonPage() {
  const api = useGroupsApi()
  const { group, me } = useOpenGroup()
  // Aquí y no en el formulario: si otro admin se adelanta, el formulario desaparece y el aviso no
  const start = useGroupAction(api.startSeason)
  const season = openSeason(group.seasons)

  return (
    <Page>
      <header>
        <h1 className="text-4xl break-words">{season ? season.name : 'Temporada'}</h1>
        {season && <p>Empezó el {dayText(season.startedAt)}.</p>}
      </header>
      <Alert>{messageFor(start.error)}</Alert>
      {season ? (
        <section aria-labelledby="puntos" className="flex flex-col gap-4">
          <h2 id="puntos" className="text-2xl">
            Cómo se puntúa
          </h2>
          <PointsTable season={season} />
          {me?.isAdmin && (
            <ButtonLink variant="secondary" to={`/g/${group.id}/temporada/editar`}>
              Cambiar nombre y puntos
            </ButtonLink>
          )}
        </section>
      ) : me?.isAdmin ? (
        <StartSeason
          isFirst={group.seasons.length === 0}
          busy={start.isPending}
          onStart={(name) => start.mutate([group.id, name])}
        />
      ) : (
        <p>Aún no ha empezado la temporada. La abre un admin del grupo.</p>
      )}
      <ButtonLink variant="link" to={`/g/${group.id}`}>
        Volver al grupo
      </ButtonLink>
    </Page>
  )
}
