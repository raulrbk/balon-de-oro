import { Button } from '../../shared/ui/controls'
import PointsTable from './PointsTable'
import { dayText, type Season } from './season'

interface Props {
  seasons: Season[]
  /** La única que se puede reabrir, si se puede */
  reopenable: Season | undefined
  busy: boolean
  onReopen: (season: Season) => void
}

export default function PastSeasons({ seasons, reopenable, busy, onReopen }: Props) {
  if (seasons.length === 0) return null
  return (
    <section aria-labelledby="anteriores" className="flex flex-col gap-3">
      <h2 id="anteriores" className="text-2xl">
        Temporadas anteriores
      </h2>
      {seasons.map((season) => (
        <details key={season.id} className="rounded-control border-2 border-noche">
          <summary className="cursor-pointer rounded-control px-4 py-3">
            <span className="font-display text-xl font-bold break-words">{season.name}</span>
          </summary>
          <div className="flex flex-col gap-4 px-4 pb-4">
            <p>
              Del {dayText(season.startedAt)} al {dayText(season.closedAt!)}
            </p>
            {season === reopenable && (
              <Button
                variant="secondary"
                aria-label={`Reabrir ${season.name}`}
                disabled={busy}
                onClick={() => onReopen(season)}
              >
                Reabrir
              </Button>
            )}
            <PointsTable season={season} />
          </div>
        </details>
      ))}
    </section>
  )
}
