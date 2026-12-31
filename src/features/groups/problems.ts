/** Las claves que lanzan las funciones de la base de datos, y cómo las llama la app */
const DATABASE_KEYS = {
  name_invalid: 'nameInvalid',
  too_many_groups: 'tooManyGroups',
  name_taken: 'nameTaken',
  not_admin: 'notAllowed',
  position_invalid: 'unknown',
  photo_invalid: 'photoFailed',
  not_a_guest: 'notAGuest',
  invite_invalid: 'inviteInvalid',
  removed: 'removed',
  last_admin: 'lastAdmin',
  not_a_member: 'notAMember',
  cannot_remove_self: 'cannotRemoveSelf',
  season_open: 'seasonOpen',
  season_name_taken: 'seasonNameTaken',
  season_closed: 'seasonClosed',
  season_not_last: 'seasonNotLast',
  season_values_invalid: 'unknown',
} as const

/**
 * Con sesión, todo el mundo tiene permiso para llamar a la base de datos, y es ella la que contesta
 * `not_admin`. Así que estos códigos solo salen cuando la petición va sin sesión: pasa con mala
 * cobertura, si el token ha caducado y no se ha podido renovar.
 */
const NO_SESSION_CODES = ['42501', 'PGRST301', 'PGRST303']

export type GroupProblem =
  | (typeof DATABASE_KEYS)[keyof typeof DATABASE_KEYS]
  | 'seasonNameInvalid'
  | 'noSession'
  | 'offline'
  | 'unknown'

/** Cada mensaje dice qué ha pasado y qué hacer */
export const PROBLEM_MESSAGES: Record<GroupProblem, string> = {
  nameInvalid: 'Escribe un nombre que no sea demasiado largo: 40 letras el grupo y 30 el tuyo.',
  tooManyGroups: 'Ya has creado 5 grupos, que es el máximo. Puedes unirte a todos los que quieras.',
  nameTaken: 'Ya hay alguien con ese nombre en el grupo. Añade tu apellido o usa tu apodo.',
  notAGuest: 'Esta ficha ya tiene dueño o está de baja.',
  photoFailed: 'No se ha podido guardar la foto. Prueba otra vez.',
  inviteInvalid: 'Este enlace ya no sirve. Pide uno nuevo a quien te invitó.',
  removed: 'Un admin te sacó de este grupo. Habla con él para que te readmita.',
  lastAdmin: 'Eres el único admin. Nombra antes a otro admin.',
  notAMember: 'Esta persona ya no está en el grupo. Readmítela primero.',
  cannotRemoveSelf: 'No puedes expulsarte a ti mismo.',
  seasonOpen: 'Otro admin ya ha empezado una temporada.',
  seasonClosed: 'Otro admin ya ha cerrado esta temporada.',
  seasonNotLast: 'Ya ha empezado otra temporada, así que esta no se puede reabrir.',
  seasonNameTaken: 'Ya hubo una temporada con ese nombre en el grupo. Elige otro.',
  seasonNameInvalid: 'Escribe un nombre para la temporada.',
  notAllowed: 'No tienes permiso para hacer esto. Pídeselo a un admin del grupo.',
  noSession: 'No hemos podido comprobar tu sesión. Comprueba tu red y prueba otra vez.',
  offline: 'No hay conexión. Comprueba tu red y prueba otra vez.',
  unknown: 'Algo ha fallado por nuestra parte. Prueba otra vez en un momento.',
}

export class GroupError extends Error {
  readonly problem: GroupProblem
  /** Vacío si no se ha llegado a la base de datos */
  readonly code: string

  constructor(problem: GroupProblem, code = '') {
    super(problem)
    this.problem = problem
    this.code = code
  }
}

export function toGroupError({ code, message }: { code: string; message: string }): GroupError {
  const known = (DATABASE_KEYS as Record<string, GroupProblem>)[message]
  if (known) return new GroupError(known, code)
  if (!code) return new GroupError('offline')
  if (NO_SESSION_CODES.includes(code)) return new GroupError('noSession', code)
  return new GroupError('unknown', code)
}

export const messageFor = (error: unknown) =>
  error ? PROBLEM_MESSAGES[error instanceof GroupError ? error.problem : 'unknown'] : null
