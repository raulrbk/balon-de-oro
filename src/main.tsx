import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Solo el juego de caracteres latino: cubre el español y pesa mucho menos
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-700.css'
import App from './app/App'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Falta el elemento #root en index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
