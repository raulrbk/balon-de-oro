const BIB =
  'M22 3H35C40 15 60 15 65 3H78L84 25C85 33 90 38 97 40V122Q97 129 90 129H64L60 125H40L36 129H10Q3 129 3 122V40C10 38 15 33 16 25Z'
const BAND = 'M3 78L50 87L97 78V85L50 94L3 85z'

function Bib({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 132" className={className}>
      <path d={BIB} fill="currentColor" className="stroke-tinta" strokeWidth="4" />
      <path d={BAND} className="fill-papel" />
    </svg>
  )
}

/** Los petos de los dos equipos, con la misma silueta que las cartas de design.md */
export default function Bibs() {
  return (
    <div aria-hidden="true" className="flex">
      <Bib className="h-28 -rotate-6 text-peto-a" />
      <Bib className="-ml-5 h-28 rotate-6 text-peto-b-carta" />
    </div>
  )
}
