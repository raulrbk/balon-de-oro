import { useNavigate } from 'react-router'
import { useGroups } from './queries'

/** Solo aparece con más de un grupo. Es el selector del móvil: conocido y fácil de tocar */
export default function GroupSwitcher({ groupId }: { groupId: string }) {
  const navigate = useNavigate()
  const groups = useGroups()
  if (!groups.data || groups.data.length < 2) return null

  return (
    <label className="flex min-w-0 flex-1 items-center gap-2">
      <span className="font-semibold">Grupo</span>
      <select
        value={groupId}
        onChange={(event) => void navigate(`/g/${event.target.value}`)}
        className="min-h-11 min-w-0 flex-1 rounded-control bg-papel px-3 text-tinta"
      >
        {groups.data.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
    </label>
  )
}
