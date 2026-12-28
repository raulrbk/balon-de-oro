import { useState } from 'react'
import { Link } from 'react-router'
import Bibs from './Bibs'
import CodeStep from './CodeStep'
import EmailStep from './EmailStep'
import GoogleButton from './GoogleButton'
import { clearPendingCode, readPendingCode, savePendingCode } from './pendingCode'

export default function SignInPage() {
  const [pending, setPending] = useState(readPendingCode)
  const [email, setEmail] = useState('')

  function handleSent(sentTo: string) {
    const next = { email: sentTo, sentAt: Date.now() }
    savePendingCode(next)
    setPending(next)
  }

  function handleChangeEmail() {
    setEmail(pending?.email ?? '')
    clearPendingCode()
    setPending(null)
  }

  return (
    <main className="mown-grass min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-8">
        <Bibs />
        <div className="flex flex-col gap-2">
          <h1 className="text-[44px] leading-none">Balón de Oro</h1>
          <p>Partidos, votos y ranking de tu grupo de fútbol.</p>
        </div>
        {pending ? (
          <CodeStep pending={pending} onSent={handleSent} onChangeEmail={handleChangeEmail} />
        ) : (
          <>
            <GoogleButton />
            <p className="flex items-center gap-3 before:h-px before:flex-1 before:bg-white after:h-px after:flex-1 after:bg-white">
              o con un código
            </p>
            <EmailStep initialEmail={email} onSent={handleSent} />
          </>
        )}
        <Link
          to="/privacidad"
          className="flex min-h-11 items-center self-center underline underline-offset-4"
        >
          Privacidad
        </Link>
      </div>
    </main>
  )
}
