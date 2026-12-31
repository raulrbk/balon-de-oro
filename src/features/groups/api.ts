import type { Tables } from '../../shared/lib/database.types'
import type { AppClient } from '../../shared/lib/supabase'
import { deletePhotoFile, removePhoto, savePhoto } from '../roster/photos'
import type { Position } from '../roster/positions'
import type { Season, SeasonValues } from '../seasons/season'
import { toGroupError } from './problems'

export interface GroupSummary {
  id: string
  name: string
}

export interface Member {
  id: string
  /** null = ficha sin cuenta */
  userId: string | null
  name: string
  isAdmin: boolean
  isActive: boolean
  position: Position | null
  /** Ruta en el almacén privado. Para verla hace falta un enlace que caduca */
  photoPath: string | null
}

export interface Group extends GroupSummary {
  members: Member[]
  /** De la más nueva a la más antigua */
  seasons: Season[]
}

export interface Invite {
  token: string
  expiresAt: string
}

export interface InvitePreview {
  name: string
  status: 'invited' | 'member' | 'removed'
  /** Solo si ya estás dentro */
  groupId: string | null
}

export interface PlayerInvitePreview {
  groupName: string
  playerName: string
  position: Position | null
  /** Ya tienes otra ficha en ese grupo y se cambiaría por esta */
  replaces: boolean
  /** La foto de esa otra ficha, que sobrará */
  ownPhoto: string | null
}

/** Cuánto duran los enlaces de las fotos */
const PHOTO_LINK_SECONDS = 60 * 60

/** Todo lo que las pantallas pueden pedir sobre grupos. Si algo falla, lanza un `GroupError` */
export interface GroupsApi {
  listGroups: () => Promise<GroupSummary[]>
  /** `null` si no existe o no es tuyo: la base de datos no distingue los dos casos */
  getGroup: (id: string) => Promise<Group | null>
  createGroup: (name: string, myName: string) => Promise<string>
  /** El enlace vivo, o `null` si no hay o ha caducado. Solo para admins */
  getInvite: (groupId: string) => Promise<Invite | null>
  /** Crea un enlace. El anterior, si lo había, deja de servir */
  renewInvite: (groupId: string) => Promise<void>
  revokeInvite: (groupId: string) => Promise<void>
  previewInvite: (token: string) => Promise<InvitePreview>
  joinGroup: (token: string, myName: string) => Promise<string>
  renameGroup: (groupId: string, name: string) => Promise<void>
  setAdmin: (memberId: string, isAdmin: boolean) => Promise<void>
  removeMember: (memberId: string) => Promise<void>
  readmitMember: (memberId: string) => Promise<void>
  updatePlayer: (memberId: string, name: string, position: Position | null) => Promise<void>
  /** Devuelve la ficha nueva */
  addGuest: (groupId: string, name: string, position: Position | null) => Promise<string>
  /** El enlace personal vivo de un invitado. Solo para admins */
  getPlayerInvite: (memberId: string) => Promise<Invite | null>
  renewPlayerInvite: (memberId: string) => Promise<void>
  previewPlayerInvite: (token: string) => Promise<PlayerInvitePreview>
  /** Te quedas con la ficha. Devuelve el grupo */
  claimPlayer: (token: string, ownPhoto: string | null) => Promise<string>
  savePhoto: (groupId: string, memberId: string, photo: Blob) => Promise<void>
  removePhoto: (memberId: string) => Promise<void>
  /** Abre una temporada, con los puntos de la anterior */
  startSeason: (groupId: string, name: string) => Promise<void>
  /** Solo si está abierta. Los puntos cuentan también para lo ya jugado */
  updateSeason: (seasonId: string, values: SeasonValues) => Promise<void>
  closeSeason: (seasonId: string) => Promise<void>
  /** Solo la última, y si no hay otra abierta */
  reopenSeason: (seasonId: string) => Promise<void>
  /** Enlaces para ver las fotos, por su ruta. Duran una hora */
  photoLinks: (paths: string[]) => Promise<Record<string, string>>
}

interface Result<T> {
  data: T
  error: { code: string; message: string } | null
}

async function unwrap<T>(request: PromiseLike<Result<T>>): Promise<NonNullable<T>> {
  const { data, error } = await request
  if (error) throw toGroupError(error)
  return data!
}

function toLiveInvite(row: { token: string; expires_at: string } | null): Invite | null {
  if (!row || new Date(row.expires_at) <= new Date()) return null
  return { token: row.token, expiresAt: row.expires_at }
}

function toSeason(row: Tables<'seasons'>): Season {
  return {
    id: row.id,
    name: row.name,
    startedAt: row.started_at,
    closedAt: row.closed_at,
    points: {
      win: row.pts_win,
      draw: row.pts_draw,
      goal: row.pts_goal,
      assist: row.pts_assist,
      cleanSheet: row.pts_clean_sheet,
      mvp: row.pts_mvp,
      ownGoal: row.pts_own_goal,
    },
    minAttendance: row.min_attendance,
    votingHours: row.voting_hours,
  }
}

const IS_UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function createGroupsApi(client: AppClient): GroupsApi {
  return {
    // Sin filtro: la base de datos ya devuelve solo los grupos de quien pregunta
    listGroups: () => unwrap(client.from('groups').select('id, name').order('name')),

    getGroup: async (id) => {
      if (!IS_UUID.test(id)) return null
      const { data, error } = await client
        .from('groups')
        .select(
          `id, name, group_admins (user_id),
          players (id, user_id, display_name, is_active, preferred_position, photo_path),
          seasons (*)`,
        )
        .eq('id', id)
        .maybeSingle()
      if (error) throw toGroupError(error)
      if (!data) return null

      const admins = new Set(data.group_admins.map((admin) => admin.user_id))
      return {
        id: data.id,
        name: data.name,
        members: data.players
          .map((player) => ({
            id: player.id,
            userId: player.user_id,
            name: player.display_name,
            isAdmin: player.user_id !== null && admins.has(player.user_id),
            isActive: player.is_active,
            position: player.preferred_position as Position | null,
            photoPath: player.photo_path,
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        seasons: data.seasons.map(toSeason).sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
      }
    },

    createGroup: (name, myName) =>
      unwrap(client.rpc('create_group', { group_name: name, member_name: myName })),

    getInvite: async (groupId) => {
      const { data, error } = await client
        .from('group_invites')
        .select('token, expires_at')
        .eq('group_id', groupId)
        .maybeSingle()
      if (error) throw toGroupError(error)
      return toLiveInvite(data)
    },

    renewInvite: async (groupId) => {
      await unwrap(client.rpc('renew_invite', { target_group: groupId }))
    },

    revokeInvite: async (groupId) => {
      await unwrap(client.rpc('revoke_invite', { target_group: groupId }))
    },

    previewInvite: async (token) => {
      const row = await unwrap(client.rpc('preview_invite', { invite_token: token }).single())
      return {
        name: row.group_name,
        status: row.status as InvitePreview['status'],
        groupId: row.group_id,
      }
    },

    joinGroup: (token, myName) =>
      unwrap(client.rpc('join_group', { invite_token: token, member_name: myName })),

    renameGroup: async (groupId, name) => {
      await unwrap(client.rpc('rename_group', { target_group: groupId, new_name: name }))
    },

    setAdmin: async (memberId, isAdmin) => {
      await unwrap(client.rpc('set_group_admin', { target_player: memberId, make_admin: isAdmin }))
    },

    removeMember: async (memberId) => {
      await unwrap(client.rpc('remove_member', { target_player: memberId }))
    },

    readmitMember: async (memberId) => {
      await unwrap(client.rpc('readmit_member', { target_player: memberId }))
    },

    // Los tipos generados no saben que la posición admite null en la base de datos
    updatePlayer: async (memberId, name, position) => {
      await unwrap(
        client.rpc('update_player', {
          target_player: memberId,
          new_name: name,
          new_position: position as string,
        }),
      )
    },

    addGuest: (groupId, name, position) =>
      unwrap(
        client.rpc('add_guest', {
          target_group: groupId,
          member_name: name,
          member_position: position as string,
        }),
      ),

    getPlayerInvite: async (memberId) => {
      const { data, error } = await client
        .from('player_invites')
        .select('token, expires_at')
        .eq('player_id', memberId)
        .maybeSingle()
      if (error) throw toGroupError(error)
      return toLiveInvite(data)
    },

    renewPlayerInvite: async (memberId) => {
      await unwrap(client.rpc('renew_player_invite', { target_player: memberId }))
    },

    previewPlayerInvite: async (token) => {
      const row = await unwrap(
        client.rpc('preview_player_invite', { invite_token: token }).single(),
      )
      return {
        groupName: row.group_name,
        playerName: row.player_name,
        position: row.player_position as Position | null,
        replaces: row.replaces,
        ownPhoto: row.own_photo,
      }
    },

    claimPlayer: async (token, ownPhoto) => {
      const groupId = await unwrap(client.rpc('claim_player', { invite_token: token }))
      if (ownPhoto) await deletePhotoFile(client, ownPhoto)
      return groupId
    },

    startSeason: async (groupId, name) => {
      await unwrap(client.rpc('start_season', { target_group: groupId, season_name: name }))
    },

    updateSeason: async (seasonId, { name, points, minAttendance, votingHours }) => {
      await unwrap(
        client.rpc('update_season', {
          target_season: seasonId,
          new_name: name,
          win: points.win,
          draw: points.draw,
          goal: points.goal,
          assist: points.assist,
          own_goal: points.ownGoal,
          clean_sheet: points.cleanSheet,
          mvp: points.mvp,
          attendance: minAttendance,
          hours: votingHours,
        }),
      )
    },

    closeSeason: async (seasonId) => {
      await unwrap(client.rpc('close_season', { target_season: seasonId }))
    },

    reopenSeason: async (seasonId) => {
      await unwrap(client.rpc('reopen_season', { target_season: seasonId }))
    },

    savePhoto: (groupId, memberId, photo) => savePhoto(client, groupId, memberId, photo),
    removePhoto: (memberId) => removePhoto(client, memberId),

    photoLinks: async (paths) => {
      const { data, error } = await client.storage
        .from('fotos')
        .createSignedUrls(paths, PHOTO_LINK_SECONDS)
      if (error) throw toGroupError({ code: '', message: error.message })
      return Object.fromEntries(
        data.flatMap(({ path, signedUrl }) => (path && signedUrl ? [[path, signedUrl]] : [])),
      )
    },
  }
}
