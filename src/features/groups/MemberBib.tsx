/** Peto pequeño con las iniciales, hasta que `roster` traiga las fotos */
export default function MemberBib({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')

  return (
    <svg viewBox="0 0 100 132" aria-hidden="true" className="h-11 shrink-0">
      <path
        d="M22 3H35C40 15 60 15 65 3H78L84 25C85 33 90 38 97 40V122Q97 129 90 129H64L60 125H40L36 129H10Q3 129 3 122V40C10 38 15 33 16 25Z"
        className="fill-peto-a stroke-tinta"
        strokeWidth="4"
      />
      <text
        x="50"
        y="88"
        textAnchor="middle"
        className="fill-tinta font-display text-[44px] font-bold"
      >
        {initials}
      </text>
    </svg>
  )
}
