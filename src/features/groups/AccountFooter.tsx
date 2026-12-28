import { Button } from '../../shared/ui/controls'
import { useAuth, useSession } from '../identity/session'

export default function AccountFooter() {
  const auth = useAuth()
  const session = useSession()

  return (
    <footer className="mt-auto flex flex-col items-center gap-1 pt-6 text-center">
      <p>
        Has entrado como{' '}
        <strong className="break-words">{session.status === 'signedIn' && session.email}</strong>
      </p>
      <Button variant="link" onClick={() => void auth.signOut()}>
        Cerrar sesión
      </Button>
    </footer>
  )
}
