import { POSITION_NAMES, POSITIONS, type Position } from './positions'

const OPTIONS = [
  ...POSITIONS.map((position) => ({ position, name: POSITION_NAMES[position].name })),
  { position: null, name: 'Sin posición' },
]

interface Props {
  value: Position | null
  onChange: (position: Position | null) => void
}

export default function PositionPicker({ value, onChange }: Props) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-2 font-semibold">Posición natural</legend>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map(({ position, name }) => (
          <label
            key={name}
            className="flex min-h-11 cursor-pointer items-center rounded-control bg-noche px-3 font-semibold has-checked:bg-papel has-checked:text-tinta has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-white"
          >
            <input
              type="radio"
              name="posicion"
              className="sr-only"
              checked={value === position}
              onChange={() => onChange(position)}
            />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
