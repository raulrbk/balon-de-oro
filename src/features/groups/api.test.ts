import { expect, test } from 'vitest'
import { toGroupError } from './problems'

test.each([
  [{ code: 'P0001', message: 'name_invalid' }, 'nameInvalid'],
  [{ code: 'P0001', message: 'too_many_groups' }, 'tooManyGroups'],
  [{ code: 'P0001', message: 'name_taken' }, 'nameTaken'],
  [{ code: 'P0001', message: 'invite_invalid' }, 'inviteInvalid'],
  [{ code: 'P0001', message: 'removed' }, 'removed'],
  [{ code: 'P0001', message: 'not_admin' }, 'notAllowed'],
  [{ code: '42501', message: 'permission denied' }, 'noSession'],
  [{ code: 'PGRST303', message: 'JWT expired' }, 'noSession'],
  [{ code: '', message: 'TypeError: Failed to fetch' }, 'offline'],
  [{ code: 'XX000', message: 'lo que sea' }, 'unknown'],
])('traduce %j a %s', (error, problem) => {
  expect(toGroupError(error)).toMatchObject({ problem, code: error.code })
})
