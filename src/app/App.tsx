import { Navigate, Route, Routes } from 'react-router'
import type { AuthApi } from '../features/identity/auth'
import { readDestination } from '../features/identity/destination'
import NoGroupPage from '../features/identity/NoGroupPage'
import { AuthContext, useSession } from '../features/identity/session'
import SignInPage from '../features/identity/SignInPage'
import LoadingScreen from './LoadingScreen'
import NotFoundPage from './NotFoundPage'
import OfflineNotice from './OfflineNotice'
import PrivacyPage from './PrivacyPage'
import RequireSession from './RequireSession'

function SignInRoute() {
  const session = useSession()
  if (session.status === 'loading') return <LoadingScreen />
  if (session.status === 'signedIn') return <Navigate to={readDestination()} replace />
  return <SignInPage />
}

export default function App({ auth }: { auth: AuthApi }) {
  return (
    <AuthContext value={auth}>
      <Routes>
        <Route path="/entrar" element={<SignInRoute />} />
        <Route path="/privacidad" element={<PrivacyPage />} />
        <Route element={<RequireSession />}>
          <Route index element={<NoGroupPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <OfflineNotice />
    </AuthContext>
  )
}
