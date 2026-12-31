import { useId } from 'react'

interface Props {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}

const BUTTON =
  'grid size-12 cursor-pointer place-items-center rounded-control border-2 border-white font-display text-3xl font-bold disabled:cursor-default disabled:opacity-40'

/** Un número que se cambia con dos botones grandes, sin teclado */
export default function Stepper({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: Props) {
  const id = useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="flex items-center justify-between gap-3 rounded-control bg-noche py-2 pr-2 pl-4"
    >
      <div>
        <p id={id} className="font-display text-xl font-bold">
          {label}
        </p>
        {hint && <p className="text-sm">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={`Bajar ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
          className={BUTTON}
        >
          <span aria-hidden="true">−</span>
        </button>
        <output className="min-w-14 text-center font-display text-3xl font-bold tabular-nums">
          {value}
          {unit}
        </output>
        <button
          type="button"
          aria-label={`Subir ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
          className={BUTTON}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  )
}
