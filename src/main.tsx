import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
// Solo el juego de caracteres latino: cubre el español y pesa mucho menos
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-700.css'
import App from './app/App'
import { createAuth } from './features/identity/auth'
import './index.css'
import { createSupabaseClient } from './shared/lib/supabase'

const root = document.getElementById('root')
if (!root) throw new Error('Falta el elemento #root en index.html')

try {
  const auth = createAuth(createSupabaseClient(import.meta.env))
  createRoot(root).render(
    <StrictMode>
      <BrowserRouter>
        <App auth={auth} />
      </BrowserRouter>
    </StrictMode>,
  )
} catch (error) {
  // Sin configuración no hay app. Se dice en pantalla en lugar de dejarla en blanco
  root.textContent = error instanceof Error ? error.message : 'La app no ha podido arrancar'
  throw error
}
