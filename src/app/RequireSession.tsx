import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { clearDestination, saveDestination } from '../features/identity/destination'
import { useSession } from '../features/identity/session'
import LoadingScreen from './LoadingScreen'

/** Envuelve las pantallas interiores. Evita enseñarlas vacías; los datos los protege la RLS */
export default function RequireSession() {
  const session = useSession()
  const { pathname, search, hash } = useLocation()
  const path = pathname + search + hash
  // Tras cerrar sesión no se guarda el destino: quizá la siguiente persona sea otra
  const shouldSave = session.status === 'signedOut' && !session.byUser

  useEffect(() => {
    if (shouldSave) saveDestination(path)
    else clearDestination()
  }, [shouldSave, path])

  if (session.status === 'loading') return <LoadingScreen />
  if (session.status === 'signedOut') return <Navigate to="/entrar" replace />
  return <Outlet />
}
