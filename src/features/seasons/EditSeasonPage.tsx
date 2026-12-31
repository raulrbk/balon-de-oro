import { useState, type SubmitEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Alert, Button, ButtonLink, ChoiceLabel, Page, TextField } from '../../shared/ui/controls'
import { useOpenGroup } from '../groups/groupContext'
import { messageFor, PROBLEM_MESSAGES } from '../groups/problems'
import { useGroupAction, useGroupsApi } from '../groups/queries'
import { exampleText, openSeason, POINT_TEXTS, type Season, type SeasonValues } from './season'
import Stepper from './Stepper'

const VOTING_CHOICES = [
  { hours: 24, text: '1 día' },
  { hours: 48, text: '2 días' },
  { hours: 72, text: '3 días' },
  { hours: 168, text: '1 semana' },
]

export default function EditSeasonPage() {
  const api = useGroupsApi()
  const navigate = useNavigate()
  const { group, me } = useOpenGroup()
  // Aquí y no en el formulario: si otro admin la cierra, el formulario desaparece y el aviso no
  const save = useGroupAction(api.updateSeason)
  const season = openSeason(group.seasons)
  const back = `/g/${group.id}/temporada`

  if (!me?.isAdmin) return <Navigate to={back} replace />
  return (
    <Page>
      <h1 className="text-4xl">Cambiar la temporada</h1>
      <Alert>{messageFor(save.error)}</Alert>
      {season ? (
        <SeasonForm
          key={season.id}
          season={season}
          busy={save.isPending}
          onSave={(values) =>
            save.mutate([season.id, values], { onSuccess: () => void navigate(back) })
          }
        />
      ) : (
        <p>Ahora no hay ninguna temporada abierta.</p>
      )}
      <ButtonLink variant="link" to={back}>
        {season ? 'Cancelar' : 'Volver a la temporada'}
      </ButtonLink>
    </Page>
  )
}

interface FormProps {
  season: Season
  busy: boolean
  onSave: (values: SeasonValues) => void
}

function SeasonForm({ season, busy, onSave }: FormProps) {
  const [name, setName] = useState(season.name)
  const [points, setPoints] = useState(season.points)
  const [minAttendance, setMinAttendance] = useState(season.minAttendance)
  const [votingHours, setVotingHours] = useState(season.votingHours)
  const [incomplete, setIncomplete] = useState(false)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    setIncomplete(!name.trim())
    if (name.trim()) onSave({ name: name.trim(), points, minAttendance, votingHours })
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      <TextField
        id="temporada"
        label="Nombre de la temporada"
        maxLength={30}
        value={name}
        onChange={(event) => setName(event.target.value)}
        problem={incomplete}
      />
      <Alert>{incomplete && PROBLEM_MESSAGES.seasonNameInvalid}</Alert>
      <section aria-labelledby="puntos" className="flex flex-col gap-2">
        <h2 id="puntos" className="text-2xl">
          Puntos
        </h2>
        {POINT_TEXTS.map(({ key, name: label }) => (
          <Stepper
            key={key}
            label={label}
            // Un gol en propia nunca suma, y lo demás nunca resta
            min={key === 'ownGoal' ? -20 : 0}
            max={key === 'ownGoal' ? 0 : 20}
            value={points[key]}
            onChange={(value) => setPoints({ ...points, [key]: value })}
          />
        ))}
        <p role="status">{exampleText(points)}</p>
      </section>
      <Stepper
        label="Mínimo de partidos"
        hint="Para optar al premio"
        unit="%"
        min={0}
        max={100}
        step={10}
        value={minAttendance}
        onChange={setMinAttendance}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-display text-xl font-bold">Plazo para votar al MVP</legend>
        <div className="flex flex-wrap gap-2">
          {VOTING_CHOICES.map(({ hours, text }) => (
            <ChoiceLabel key={hours}>
              <input
                type="radio"
                name="plazo"
                className="sr-only"
                checked={votingHours === hours}
                onChange={() => setVotingHours(hours)}
              />
              {text}
            </ChoiceLabel>
          ))}
        </div>
      </fieldset>
      <p>Los puntos nuevos cuentan para toda la temporada, también para lo que ya habéis jugado.</p>
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Guardando…' : 'Guardar'}
      </Button>
    </form>
  )
}
