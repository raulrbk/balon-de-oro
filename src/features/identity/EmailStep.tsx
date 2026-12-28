import { useState, type SubmitEvent } from 'react'
import { PROBLEM_MESSAGES, type AuthProblem } from './problems'
import { useAuth } from './session'
import { Button, Alert, TextField } from '../../shared/ui/controls'

const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Props {
  initialEmail: string
  onSent: (email: string) => void
}

export default function EmailStep({ initialEmail, onSent }: Props) {
  const auth = useAuth()
  const [email, setEmail] = useState(initialEmail)
  const [problem, setProblem] = useState<AuthProblem | null>(null)
  const [sending, setSending] = useState(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    if (!LOOKS_LIKE_EMAIL.test(cleanEmail)) return setProblem('invalidEmail')

    setProblem(null)
    setSending(true)
    const failure = await auth.sendCode(cleanEmail)
    setSending(false)
    if (failure) setProblem(failure)
    else onSent(cleanEmail)
  }

  return (
    // `noValidate`: el aviso lo damos nosotros, en español y con el mismo aspecto en cada móvil
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
      <TextField
        id="email"
        label="Tu email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        problem={problem === 'invalidEmail'}
      />
      <Alert id="email-problema">{problem && PROBLEM_MESSAGES[problem]}</Alert>
      <Button type="submit" variant="secondary" disabled={sending}>
        {sending ? 'Enviando…' : 'Enviar código'}
      </Button>
    </form>
  )
}
