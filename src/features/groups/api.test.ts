import { expect, test } from 'vitest'
import { toGroupError } from './problems'

test.each([
  [{ code: 'P0001', message: 'name_invalid' }, 'nameInvalid'],
  [{ code: 'P0001', message: 'too_many_groups' }, 'tooManyGroups'],
  [{ code: '23505', message: 'duplicate key value … "players_active_name"' }, 'nameTaken'],
  [{ code: '42501', message: 'permission denied' }, 'notAllowed'],
  [{ code: '', message: 'TypeError: Failed to fetch' }, 'offline'],
  [{ code: 'XX000', message: 'lo que sea' }, 'unknown'],
])('traduce %j a %s', (error, problem) => {
  expect(toGroupError(error)).toMatchObject({ problem, code: error.code })
})
