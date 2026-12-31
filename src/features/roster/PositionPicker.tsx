import { ChoiceLabel } from '../../shared/ui/controls'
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
          <ChoiceLabel key={name}>
            <input
              type="radio"
              name="posicion"
              className="sr-only"
              checked={value === position}
              onChange={() => onChange(position)}
            />
            {name}
          </ChoiceLabel>
        ))}
      </div>
    </fieldset>
  )
}
