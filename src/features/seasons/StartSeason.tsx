import { useState, type SubmitEvent } from 'react'
import { Alert, Button, TextField } from '../../shared/ui/controls'
import { PROBLEM_MESSAGES } from '../groups/problems'

interface Props {
  /** Sin temporadas anteriores, los puntos son los de partida */
  isFirst: boolean
  busy: boolean
  onStart: (name: string) => void
}

export default function StartSeason({ isFirst, busy, onStart }: Props) {
  const [name, setName] = useState(() => `Temporada ${new Date().getFullYear()}`)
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
        {isFirst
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
