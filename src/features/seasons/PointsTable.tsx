import { exampleText, minimumText, POINT_TEXTS, votingText, type Season } from './season'

/** Cómo se puntúa en una temporada */
export default function PointsTable({ season }: { season: Season }) {
  return (
    <>
      <dl className="flex flex-col gap-2">
        {POINT_TEXTS.map(({ key, name, who }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-4 rounded-control bg-noche px-4 py-3"
          >
            <dt>
              <span className="block font-display text-xl font-bold">{name}</span>
              <span className="text-sm">{who}</span>
            </dt>
            <dd className="font-display text-3xl font-bold tabular-nums">{season.points[key]}</dd>
          </div>
        ))}
      </dl>
      <p>{exampleText(season.points)}</p>
      <p>{minimumText(season.minAttendance)}</p>
      <p>{votingText(season.votingHours)}</p>
    </>
  )
}
