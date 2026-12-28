import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
// Solo el juego de caracteres latino: cubre el español y pesa mucho menos
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-700.css'
import App from './app/App'
import { createGroupsApi } from './features/groups/api'
import { createAuth } from './features/identity/auth'
import './index.css'
import { createSupabaseClient } from './shared/lib/supabase'

const root = document.getElementById('root')
if (!root) throw new Error('Falta el elemento #root en index.html')

try {
  const client = createSupabaseClient(import.meta.env)
  const auth = createAuth(client)
  const groups = createGroupsApi(client)
  createRoot(root).render(
    <StrictMode>
      <BrowserRouter>
        <App auth={auth} groups={groups} />
      </BrowserRouter>
    </StrictMode>,
  )
} catch (error) {
  // Sin configuración no hay app. Se dice en pantalla en lugar de dejarla en blanco
  root.textContent = error instanceof Error ? error.message : 'La app no ha podido arrancar'
  throw error
}
