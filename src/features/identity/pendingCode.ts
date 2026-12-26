const KEY = 'balon-de-oro-codigo-pedido'

export interface PendingCode {
  email: string
  sentAt: number
}

/**
 * Se guarda porque al cambiar a la app del correo el móvil puede descargar esta página, y al volver
 * habría que empezar de cero. Solo contiene el email y la hora, nunca el código.
 */
export function savePendingCode(pending: PendingCode) {
  sessionStorage.setItem(KEY, JSON.stringify(pending))
}

export function readPendingCode(): PendingCode | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<PendingCode> | null
    return value?.email && value.sentAt ? { email: value.email, sentAt: value.sentAt } : null
  } catch {
    return null
  }
}

export function clearPendingCode() {
  sessionStorage.removeItem(KEY)
}
