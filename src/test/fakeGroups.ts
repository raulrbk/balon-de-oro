import { vi } from 'vitest'
import type { Group, GroupsApi } from '../features/groups/api'
import type { Season } from '../features/seasons/season'

export const season2027: Season = {
  id: 's1',
  name: 'Temporada 2027',
  startedAt: '2027-01-10T12:00:00Z',
  closedAt: null,
  points: { win: 3, draw: 1, goal: 2, assist: 1, cleanSheet: 2, mvp: 3, ownGoal: -1 },
  minAttendance: 50,
  votingHours: 48,
}

/** Un grupo con Ana de admin y Dani de miembro */
export const jueves: Group = {
  id: 'g1',
  name: 'Los del jueves',
  seasons: [],
  members: [
    {
      id: 'p1',
      userId: 'u-ana',
      name: 'Ana',
      isAdmin: true,
      isActive: true,
      position: null,
      photoPath: null,
    },
    {
      id: 'p2',
      userId: 'u1',
      name: 'Dani',
      isAdmin: false,
      isActive: true,
      position: null,
      photoPath: null,
    },
  ],
}

/** El mismo grupo, con Dani también de admin */
export const asAdmin: Group = {
  ...jueves,
  members: jueves.members.map((member) => ({ ...member, isAdmin: true })),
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
    getInvite: vi.fn<GroupsApi['getInvite']>(() => Promise.resolve(null)),
    renewInvite: vi.fn<GroupsApi['renewInvite']>(() => Promise.resolve()),
    revokeInvite: vi.fn<GroupsApi['revokeInvite']>(() => Promise.resolve()),
    previewInvite: vi.fn<GroupsApi['previewInvite']>(() =>
      Promise.resolve({ name: 'Los del jueves', status: 'invited', groupId: null }),
    ),
    joinGroup: vi.fn<GroupsApi['joinGroup']>(() => Promise.resolve('g1')),
    renameGroup: vi.fn<GroupsApi['renameGroup']>(() => Promise.resolve()),
    setAdmin: vi.fn<GroupsApi['setAdmin']>(() => Promise.resolve()),
    removeMember: vi.fn<GroupsApi['removeMember']>(() => Promise.resolve()),
    updatePlayer: vi.fn<GroupsApi['updatePlayer']>(() => Promise.resolve()),
    addGuest: vi.fn<GroupsApi['addGuest']>(() => Promise.resolve('p-nueva')),
    getPlayerInvite: vi.fn<GroupsApi['getPlayerInvite']>(() => Promise.resolve(null)),
    renewPlayerInvite: vi.fn<GroupsApi['renewPlayerInvite']>(() => Promise.resolve()),
    previewPlayerInvite: vi.fn<GroupsApi['previewPlayerInvite']>(() =>
      Promise.resolve({
        groupName: 'Los del jueves',
        playerName: 'Rubén',
        position: 'GK',
        replaces: false,
        ownPhoto: null,
      }),
    ),
    claimPlayer: vi.fn<GroupsApi['claimPlayer']>(() => Promise.resolve('g1')),
    savePhoto: vi.fn<GroupsApi['savePhoto']>(() => Promise.resolve()),
    removePhoto: vi.fn<GroupsApi['removePhoto']>(() => Promise.resolve()),
    photoLinks: vi.fn<GroupsApi['photoLinks']>((paths) =>
      Promise.resolve(
        Object.fromEntries(paths.map((path) => [path, `https://fotos.local/${path}`])),
      ),
    ),
    startSeason: vi.fn<GroupsApi['startSeason']>(() => Promise.resolve()),
    updateSeason: vi.fn<GroupsApi['updateSeason']>(() => Promise.resolve()),
    closeSeason: vi.fn<GroupsApi['closeSeason']>(() => Promise.resolve()),
    reopenSeason: vi.fn<GroupsApi['reopenSeason']>(() => Promise.resolve()),
    readmitMember: vi.fn<GroupsApi['readmitMember']>(() => Promise.resolve()),
  } satisfies GroupsApi
}
