import { useEffect, useState, type SubmitEvent } from 'react'
import type { PendingCode } from './pendingCode'
import { PROBLEM_MESSAGES, type AuthProblem } from './problems'
import { useAuth } from './session'
import { Button, Alert, TextField } from '../../shared/ui/controls'

const RESEND_AFTER_SECONDS = 60
const CODE_LENGTH = 6

function useSecondsLeft(sentAt: number) {
  const [now, setNow] = useState(() => Date.now())
  const secondsLeft = Math.ceil((sentAt - now) / 1000) + RESEND_AFTER_SECONDS

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [sentAt])

  // Entre un envío y el siguiente tic, `now` va por detrás de `sentAt`
  return Math.min(RESEND_AFTER_SECONDS, Math.max(0, secondsLeft))
}

interface Props {
  pending: PendingCode
  onSent: (email: string) => void
  onChangeEmail: () => void
}

export default function CodeStep({ pending, onSent, onChangeEmail }: Props) {
  const auth = useAuth()
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState<AuthProblem | null>(null)
  const [busy, setBusy] = useState(false)
  const secondsLeft = useSecondsLeft(pending.sentAt)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (code.length !== CODE_LENGTH) return setProblem('incompleteCode')

    setProblem(null)
    setBusy(true)
    // Si va bien, cambia la sesión y la app sale sola de esta pantalla
    setProblem(await auth.verifyCode(pending.email, code))
    setBusy(false)
  }

  async function resend() {
    setProblem(null)
    setBusy(true)
    const failure = await auth.sendCode(pending.email)
    setBusy(false)
    if (failure) return setProblem(failure)
    setCode('')
    onSent(pending.email)
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
      <p>
        Hemos enviado un código a <strong className="break-words">{pending.email}</strong>. Si no
        llega, mira en spam.
      </p>
      <TextField
        id="codigo"
        label="Código de 6 cifras"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        problem={problem === 'wrongCode' || problem === 'incompleteCode'}
        className="font-display text-3xl font-bold tracking-[0.3em]"
      />
      <Alert id="codigo-problema">{problem && PROBLEM_MESSAGES[problem]}</Alert>
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Un momento…' : 'Entrar'}
      </Button>
      <Button variant="secondary" disabled={busy || secondsLeft > 0} onClick={() => void resend()}>
        {secondsLeft > 0 ? `Enviar otro en ${secondsLeft} s` : 'Enviar otro'}
      </Button>
      <Button variant="link" onClick={onChangeEmail}>
        Cambiar email
      </Button>
    </form>
  )
}
