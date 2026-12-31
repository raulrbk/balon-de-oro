import { Link } from 'react-router'
import PlayerCard from '../../shared/ui/PlayerCard'
import { POSITION_NAMES, POSITIONS } from '../roster/positions'
import type { Group, Member } from './api'
import { usePhotoLinks } from './queries'

const LINES = [
  ...POSITIONS.map((position) => ({ position, title: POSITION_NAMES[position].name })),
  { position: null, title: 'Sin posición' },
]

/** La plantilla, repartida por líneas como en el campo */
export default function Squad({ group, me }: { group: Group; me: Member | undefined }) {
  const active = group.members.filter((member) => member.isActive)
  const links = usePhotoLinks(active)

  return (
    <section aria-labelledby="plantilla" className="flex flex-col gap-5">
      <h2 id="plantilla" className="text-2xl">
        Plantilla
      </h2>
      {LINES.map(({ position, title }) => {
        const members = active.filter((member) => member.position === position)
        if (members.length === 0) return null
        return (
          <div key={title} className="flex flex-col gap-2">
            <h3 className="font-semibold">{title}</h3>
            <ul aria-label={title} className="grid grid-cols-3 gap-3">
              {members.map((member) => (
                <SquadCard
                  key={member.id}
                  to={`/g/${group.id}/fichas/${member.id}`}
                  member={member}
                  isMe={member.id === me?.id}
                  photoUrl={member.photoPath ? links[member.photoPath] : undefined}
                />
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

interface CardProps {
  to: string
  member: Member
  isMe: boolean
  photoUrl: string | undefined
}

function SquadCard({ to, member, isMe, photoUrl }: CardProps) {
  const tags = [member.isAdmin && 'Admin', !member.userId && 'Invitado'].filter(Boolean)
  const label = [member.name + (isMe ? ' (tú)' : ''), ...tags].join(', ')

  return (
    <li>
      <Link to={to} aria-label={label} className="flex flex-col items-center gap-1 rounded-control">
        <PlayerCard
          name={member.name}
          position={member.position ? POSITION_NAMES[member.position].short : undefined}
          photoUrl={photoUrl}
          className="w-full"
        />
        <span className="min-h-6 text-center text-sm font-semibold">
          {[isMe && 'Tú', ...tags].filter(Boolean).join(', ')}
        </span>
      </Link>
    </li>
  )
}
