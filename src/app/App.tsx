import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import type { GroupsApi } from '../features/groups/api'
import GroupLayout from '../features/groups/GroupLayout'
import GroupPage from '../features/groups/GroupPage'
import HomePage from '../features/groups/HomePage'
import JoinPage from '../features/groups/JoinPage'
import NewGroupPage from '../features/groups/NewGroupPage'
import { GroupsContext } from '../features/groups/queries'
import SettingsPage from '../features/groups/SettingsPage'
import type { AuthApi } from '../features/identity/auth'
import { readDestination } from '../features/identity/destination'
import { AuthContext, useAuth, useSession } from '../features/identity/session'
import SignInPage from '../features/identity/SignInPage'
import ClaimPage from '../features/roster/ClaimPage'
import NewGuestPage from '../features/roster/NewGuestPage'
import PlayerPage from '../features/roster/PlayerPage'
import EditSeasonPage from '../features/seasons/EditSeasonPage'
import SeasonPage from '../features/seasons/SeasonPage'
import { createQueryClient } from '../shared/lib/queryClient'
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

function DataProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const [queryClient] = useState(createQueryClient)

  // Cuando la sesión se renueva, se repite lo que falló por no tenerla
  useEffect(
    () =>
      auth.subscribe(() => {
        void queryClient.refetchQueries({
          type: 'active',
          predicate: (query) => query.state.status === 'error',
        })
      }),
    [auth, queryClient],
  )

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

/** Al cambiar de persona se tiran los datos en memoria: en un móvil compartido serían de otra */
function DataPerPerson({ children }: { children: ReactNode }) {
  const session = useSession()
  const person = session.status === 'signedIn' ? session.userId : 'nadie'
  return <DataProvider key={person}>{children}</DataProvider>
}

export default function App({ auth, groups }: { auth: AuthApi; groups: GroupsApi }) {
  return (
    <AuthContext value={auth}>
      <GroupsContext value={groups}>
        <DataPerPerson>
          <Routes>
            <Route path="/entrar" element={<SignInRoute />} />
            <Route path="/privacidad" element={<PrivacyPage />} />
            <Route element={<RequireSession />}>
              <Route index element={<HomePage />} />
              <Route path="/grupos/nuevo" element={<NewGroupPage />} />
              <Route path="/ficha/:token" element={<ClaimPage />} />
              <Route path="/unirse/:token" element={<JoinPage />} />
              <Route path="/g/:groupId" element={<GroupLayout />}>
                <Route index element={<GroupPage />} />
                <Route path="fichas/nueva" element={<NewGuestPage />} />
                <Route path="fichas/:playerId" element={<PlayerPage />} />
                <Route path="temporada" element={<SeasonPage />} />
                <Route path="temporada/editar" element={<EditSeasonPage />} />
                <Route path="ajustes" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          <OfflineNotice />
        </DataPerPerson>
      </GroupsContext>
    </AuthContext>
  )
}
