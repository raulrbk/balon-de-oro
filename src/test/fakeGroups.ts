import { vi } from 'vitest'
import type { Group, GroupsApi } from '../features/groups/api'

/** Un grupo con Ana de admin y Dani de miembro */
export const jueves: Group = {
  id: 'g1',
  name: 'Los del jueves',
  members: [
    { id: 'p1', userId: 'u-ana', name: 'Ana', isAdmin: true, isActive: true },
    { id: 'p2', userId: 'u1', name: 'Dani', isAdmin: false, isActive: true },
  ],
}

/** Grupos de mentira para probar pantallas sin red. Por defecto, la persona no está en ninguno */
export function fakeGroups(groups: Group[] = []) {
  return {
    listGroups: vi.fn<GroupsApi['listGroups']>(() =>
      Promise.resolve(groups.map(({ id, name }) => ({ id, name }))),
    ),
    getGroup: vi.fn<GroupsApi['getGroup']>((id) =>
      Promise.resolve(groups.find((group) => group.id === id) ?? null),
    ),
    createGroup: vi.fn<GroupsApi['createGroup']>(() => Promise.resolve('g-nuevo')),
  } satisfies GroupsApi
}
