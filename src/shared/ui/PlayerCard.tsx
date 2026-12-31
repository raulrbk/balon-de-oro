import { useId, type ReactNode } from 'react'
import { fitName } from './cardName'
import { PHOTO_AREA } from './photoArea'

// Silueta y capas de spec/design.md, en un lienzo de 100 × 132
const BIB =
  'M22 3H35C40 15 60 15 65 3H78L84 25C85 33 90 38 97 40V122Q97 129 90 129H64L60 125H40L36 129H10Q3 129 3 122V40C10 38 15 33 16 25Z'
const PHOTO =
  'M26 9H32C39 21 61 21 68 9H74L78 27C80 36 85 42 91 44V79L50 87L9 79V44C15 42 20 36 22 27Z'
const BAND = 'M3 78L50 87L97 78V85L50 94L3 85z'
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30)

const TEAMS = {
  a: { fabric: 'fill-peto-a', text: 'fill-tinta' },
  b: { fabric: 'fill-peto-b-carta', text: 'fill-white' },
}

interface Props {
  name: string
  /** Siglas: POR, DEF, MED o DEL */
  position?: string
  photoUrl?: string
  /** En vez de `photoUrl`, para dibujar la foto de otra forma dentro del mismo hueco */
  photo?: ReactNode
  team?: keyof typeof TEAMS
  className?: string
}

const initialsOf = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')

/** La carta es un dibujo: quien la usa pone al lado, o en su enlace, el texto que se lee en voz alta */
export default function PlayerCard({
  name,
  position,
  photoUrl,
  photo,
  team = 'a',
  className = '',
}: Props) {
  const id = useId()
  const colors = TEAMS[team]
  const { lines, size } = fitName(name)

  return (
    <svg
      viewBox="0 0 100 132"
      aria-hidden="true"
      className={`drop-shadow-[0_3px_3px_rgb(16_38_27/0.45)] ${className}`}
    >
      <defs>
        <clipPath id={`${id}-foto`}>
          <path d={PHOTO} />
        </clipPath>
        <clipPath id={`${id}-peto`}>
          <path d={BIB} />
        </clipPath>
        <pattern id={`${id}-malla`} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.7" className="fill-tinta" opacity="0.22" />
        </pattern>
      </defs>

      <path d={BIB} className={colors.fabric} />
      <rect width="100" height="132" fill={`url(#${id}-malla)`} clipPath={`url(#${id}-peto)`} />

      <g clipPath={`url(#${id}-foto)`}>
        <rect width="100" height="100" className="fill-white" opacity="0.28" />
        {RAYS.map((angle) => (
          <path
            key={angle}
            d="M50 50L43 -40H57Z"
            transform={`rotate(${angle} 50 50)`}
            className="fill-white"
            opacity="0.3"
          />
        ))}
        {photo ??
          (photoUrl ? (
            <image
              href={photoUrl}
              x={PHOTO_AREA.x}
              y={PHOTO_AREA.y}
              width={PHOTO_AREA.size}
              height={PHOTO_AREA.size}
              preserveAspectRatio="xMidYMin slice"
            />
          ) : (
            <text
              x="50"
              y="66"
              textAnchor="middle"
              className="fill-tinta font-display text-[34px] font-bold"
            >
              {initialsOf(name)}
            </text>
          ))}
      </g>

      <path d={BAND} className="fill-papel" />
      <path
        d={BIB}
        fill="none"
        className="stroke-white"
        opacity="0.55"
        strokeWidth="1"
        strokeDasharray="2.5 2"
        transform="translate(3.5 4.6) scale(0.93)"
      />
      <text
        x="50"
        textAnchor="middle"
        className={`font-display font-bold ${colors.text}`}
        fontSize={size}
      >
        {lines.map((line, i) => (
          <tspan key={i} x="50" y={(lines.length === 1 ? 109 : 103) + i * 10}>
            {line}
          </tspan>
        ))}
      </text>
      {position && (
        <text
          x="50"
          y={lines.length === 1 ? 119.5 : 121}
          textAnchor="middle"
          className={`text-[8px] font-bold ${colors.text}`}
        >
          {position}
        </text>
      )}
      <path d={BIB} fill="none" className="stroke-tinta" strokeWidth="2.6" />
    </svg>
  )
}
