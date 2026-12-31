import { useState, type SubmitEvent } from 'react'
import { Alert, Button, TextField } from '../../shared/ui/controls'
import { PROBLEM_MESSAGES } from '../groups/problems'
import type { Season } from './season'

interface Props {
  /** Sin ninguna, los puntos son los de partida */
  previous: Season[]
  busy: boolean
  onStart: (name: string) => void
}

/** El año en curso. Si ya se usó, el siguiente: en diciembre se cierra una y se empieza otra */
function suggestedName(previous: Season[]) {
  const year = new Date().getFullYear()
  const names = [year, year + 1].map((number) => `Temporada ${number}`)
  return names.find((name) => previous.every((season) => season.name !== name)) ?? ''
}

export default function StartSeason({ previous, busy, onStart }: Props) {
  const [name, setName] = useState(() => suggestedName(previous))
  const [incomplete, setIncomplete] = useState(false)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    setIncomplete(!name.trim())
    if (name.trim()) onStart(name.trim())
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <TextField
        id="temporada"
        label="Nombre de la temporada"
        maxLength={30}
        value={name}
        onChange={(event) => setName(event.target.value)}
        problem={incomplete}
      />
      <p>
        {previous.length === 0
          ? 'Empieza con unos puntos que ya funcionan. Después puedes cambiarlos.'
          : 'Empieza con los puntos de la temporada anterior. Después puedes cambiarlos.'}
      </p>
      <Alert>{incomplete && PROBLEM_MESSAGES.seasonNameInvalid}</Alert>
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Empezando…' : 'Empezar la temporada'}
      </Button>
    </form>
  )
}
