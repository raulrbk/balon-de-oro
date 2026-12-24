import { useAuth, useSession } from './session'

/** Portada provisional: el módulo `groups` la sustituirá */
export default function NoGroupPage() {
  const auth = useAuth()
  const session = useSession()

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-4xl">Ya estás dentro</h1>
      <p>Todavía no estás en ningún grupo. Pide a quien lo organiza que te añada con este email:</p>
      <p className="rounded-control bg-noche px-4 py-3 font-bold break-words">
        {session.status === 'signedIn' && session.email}
      </p>
      <button
        type="button"
        onClick={() => void auth.signOut()}
        className="min-h-12 cursor-pointer rounded-control border-2 border-white font-bold"
      >
        Cerrar sesión
      </button>
    </main>
  )
}
