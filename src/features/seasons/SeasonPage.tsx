import ConfirmButton from '../../shared/ui/ConfirmButton'
import { Alert, ButtonLink, Page } from '../../shared/ui/controls'
import { useOpenGroup } from '../groups/groupContext'
import { messageFor } from '../groups/problems'
import { useGroupAction, useGroupsApi } from '../groups/queries'
import PastSeasons from './PastSeasons'
import PointsTable from './PointsTable'
import { dayText, openSeason } from './season'
import StartSeason from './StartSeason'

export default function SeasonPage() {
  const api = useGroupsApi()
  const { group, me } = useOpenGroup()
  // Aquí y no en cada parte: si otro admin se adelanta, esa parte desaparece y el aviso no
  const start = useGroupAction(api.startSeason)
  const close = useGroupAction(api.closeSeason)
  const reopen = useGroupAction(api.reopenSeason)
  const actions = [start, close, reopen]
  const busy = actions.some((action) => action.isPending)

  /** Cada acción borra el aviso de la anterior */
  function run(action: () => void) {
    actions.forEach(({ reset }) => reset())
    action()
  }

  const season = openSeason(group.seasons)
  const past = group.seasons.filter((other) => other !== season)
  return (
    <Page>
      <header>
        <h1 className="text-4xl break-words">{season ? season.name : 'Temporada'}</h1>
        {season && <p>Empezó el {dayText(season.startedAt)}.</p>}
      </header>
      <Alert>{messageFor(start.error ?? close.error ?? reopen.error)}</Alert>
      {season ? (
        <section aria-labelledby="puntos" className="flex flex-col gap-4">
          <h2 id="puntos" className="text-2xl">
            Cómo se puntúa
          </h2>
          <PointsTable season={season} />
          {me?.isAdmin && (
            <>
              <ButtonLink variant="secondary" to={`/g/${group.id}/temporada/editar`}>
                Cambiar nombre y puntos
              </ButtonLink>
              <ConfirmButton
                warning="El nombre y los puntos ya no se podrán cambiar. Podrás reabrirla mientras no empieces otra."
                confirmText="Sí, cerrar"
                busy={busy}
                onConfirm={() => run(() => close.mutate([season.id]))}
              >
                Cerrar la temporada
              </ConfirmButton>
            </>
          )}
        </section>
      ) : me?.isAdmin ? (
        <StartSeason
          previous={past}
          busy={start.isPending}
          onStart={(name) => run(() => start.mutate([group.id, name]))}
        />
      ) : (
        <p>Aún no ha empezado la temporada. La abre un admin del grupo.</p>
      )}
      <PastSeasons
        seasons={past}
        reopenable={me?.isAdmin && !season ? past[0] : undefined}
        busy={busy}
        onReopen={({ id }) => run(() => reopen.mutate([id]))}
      />
      <ButtonLink variant="link" to={`/g/${group.id}`}>
        Volver al grupo
      </ButtonLink>
    </Page>
  )
}
