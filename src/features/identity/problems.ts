export type AuthProblem =
  | 'invalidEmail'
  | 'wrongCode'
  | 'incompleteCode'
  | 'tooMany'
  | 'offline'
  | 'googleCancelled'
  | 'googleFailed'
  | 'unknown'

/** Cada mensaje dice qué ha pasado y qué hacer */
export const PROBLEM_MESSAGES: Record<AuthProblem, string> = {
  invalidEmail: 'Revisa el email: tiene que ser como nombre@correo.com.',
  // Supabase no distingue los dos casos, así que el mensaje cubre ambos
  wrongCode: 'El código no es correcto o ha caducado. Revísalo o pide otro.',
  incompleteCode: 'Escribe las 6 cifras del código.',
  tooMany: 'Demasiados intentos seguidos. Espera unos minutos y prueba otra vez.',
  offline: 'No hay conexión. Comprueba tu red y prueba otra vez.',
  googleCancelled: 'No has terminado de entrar con Google. Prueba otra vez o usa tu email.',
  googleFailed: 'Google no ha podido completar el acceso. Prueba otra vez o usa tu email.',
  unknown: 'Algo ha fallado por nuestra parte. Prueba otra vez en un momento.',
}

interface SupabaseAuthError {
  name?: string
  code?: string
  status?: number
}

export function toProblem(error: SupabaseAuthError): AuthProblem {
  if (error.name === 'AuthRetryableFetchError' && !error.status) return 'offline'
  if (error.status === 429) return 'tooMany'
  if (error.code === 'otp_expired') return 'wrongCode'
  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
    return 'invalidEmail'
  }
  return 'unknown'
}
