const KEY = 'balon-de-oro-destino'
const HOME = '/'
const EXPIRES_AFTER_MS = 60 * 60_000

interface SavedDestination {
  path: string
  savedAt: number
}

/**
 * Guarda a dónde iba la persona antes de pedirle que entre. En `localStorage` y no en
 * `sessionStorage`: al ir a mirar el correo, el móvil puede descartar la pestaña con lo que guardaba.
 */
export function saveDestination(path: string) {
  localStorage.setItem(KEY, JSON.stringify({ path, savedAt: Date.now() }))
}

/** Caduca en una hora, como el código, para no llevar a nadie a un enlace de hace días */
function readSavedPath(): string | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SavedDestination | null
    return saved && Date.now() - saved.savedAt < EXPIRES_AFTER_MS ? saved.path : undefined
  } catch {
    return undefined
  }
}

/**
 * Se valida al leer, no al guardar: así da igual cómo haya llegado el valor. Solo vale una ruta de
 * la propia app, para que un enlace manipulado no pueda usar el acceso para mandar a otra web.
 */
export function readDestination(): string {
  const path = readSavedPath()
  if (!path?.startsWith('/') || !URL.canParse(path, location.origin)) return HOME

  const url = new URL(path, location.origin)
  // El navegador entiende "//otra.web" y "/\otra.web" como otra dirección, y no como una ruta
  if (url.origin !== location.origin || url.pathname.startsWith('//')) return HOME
  if (url.pathname.replace(/\/+$/, '') === '/entrar') return HOME

  return url.pathname + url.search + url.hash
}

export function clearDestination() {
  localStorage.removeItem(KEY)
}
