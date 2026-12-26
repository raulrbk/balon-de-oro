const KEY = 'balon-de-oro-destino'
const HOME = '/'

/** Guarda a dónde iba la persona antes de pedirle que entre */
export function saveDestination(path: string) {
  sessionStorage.setItem(KEY, path)
}

/**
 * Se valida al leer, no al guardar: así da igual cómo haya llegado el valor. Solo vale una ruta de
 * la propia app, para que un enlace manipulado no pueda usar el acceso para mandar a otra web.
 */
export function readDestination(): string {
  const path = sessionStorage.getItem(KEY)
  if (!path?.startsWith('/') || !URL.canParse(path, location.origin)) return HOME

  const url = new URL(path, location.origin)
  // El navegador entiende "//otra.web" y "/\otra.web" como otra dirección, y no como una ruta
  if (url.origin !== location.origin || url.pathname.startsWith('//')) return HOME
  if (url.pathname.replace(/\/+$/, '') === '/entrar') return HOME

  return url.pathname + url.search + url.hash
}

export function clearDestination() {
  sessionStorage.removeItem(KEY)
}
