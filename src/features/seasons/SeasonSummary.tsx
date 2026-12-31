import { ButtonLink } from '../../shared/ui/controls'
import type { Group } from '../groups/api'
import { openSeason } from './season'

/** La temporada en la pantalla del grupo, a un toque de cómo se puntúa */
export default function SeasonSummary({ group, isAdmin }: { group: Group; isAdmin: boolean }) {
  const season = openSeason(group.seasons)
  const page = `/g/${group.id}/temporada`

  if (!season && isAdmin) {
    return (
      <ButtonLink variant="secondary" to={page}>
        Empezar la temporada
      </ButtonLink>
    )
  }
  return (
    <section
      aria-label="Temporada"
      className="flex flex-wrap items-center justify-between gap-x-4 rounded-control bg-noche px-4 py-2"
    >
      <p className="min-w-0 font-display text-xl font-bold break-words">
        {season ? season.name : 'Aún no ha empezado la temporada'}
      </p>
      {(season || group.seasons.length > 0) && (
        <ButtonLink variant="link" className="px-0!" to={page}>
          {season ? 'Cómo se puntúa' : 'Ver las anteriores'}
        </ButtonLink>
      )}
    </section>
  )
}
