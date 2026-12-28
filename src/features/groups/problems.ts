/** Las claves que lanzan las funciones de la base de datos, y cómo las llama la app */
const DATABASE_KEYS = {
  name_invalid: 'nameInvalid',
  too_many_groups: 'tooManyGroups',
  name_taken: 'nameTaken',
  not_admin: 'notAllowed',
  invite_invalid: 'inviteInvalid',
  removed: 'removed',
  last_admin: 'lastAdmin',
  not_a_member: 'notAMember',
  cannot_remove_self: 'cannotRemoveSelf',
} as const

export type GroupProblem =
  (typeof DATABASE_KEYS)[keyof typeof DATABASE_KEYS] | 'offline' | 'unknown'

/** Cada mensaje dice qué ha pasado y qué hacer */
export const PROBLEM_MESSAGES: Record<GroupProblem, string> = {
  nameInvalid: 'Escribe un nombre que no sea demasiado largo: 40 letras el grupo y 30 el tuyo.',
  tooManyGroups: 'Ya has creado 5 grupos, que es el máximo. Puedes unirte a todos los que quieras.',
  nameTaken: 'Ya hay alguien con ese nombre en el grupo. Añade tu apellido o usa tu apodo.',
  inviteInvalid: 'Este enlace ya no sirve. Pide uno nuevo a quien te invitó.',
  removed: 'Un admin te sacó de este grupo. Habla con él para que te readmita.',
  lastAdmin: 'Eres el único admin. Nombra antes a otro admin.',
  notAMember: 'Esta persona ya no está en el grupo. Readmítela primero.',
  cannotRemoveSelf: 'No puedes expulsarte a ti mismo.',
  notAllowed: 'No tienes permiso para hacer esto. Pídeselo a un admin del grupo.',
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
  if (code === '42501') return new GroupError('notAllowed', code)
  return new GroupError('unknown', code)
}

export const messageFor = (error: unknown) =>
  error ? PROBLEM_MESSAGES[error instanceof GroupError ? error.problem : 'unknown'] : null
