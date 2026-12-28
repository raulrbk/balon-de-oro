import type { AppClient } from '../../shared/lib/supabase'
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
}

export interface Group extends GroupSummary {
  members: Member[]
}

/** Todo lo que las pantallas pueden pedir sobre grupos. Si algo falla, lanza un `GroupError` */
export interface GroupsApi {
  listGroups: () => Promise<GroupSummary[]>
  /** `null` si no existe o no es tuyo: la base de datos no distingue los dos casos */
  getGroup: (id: string) => Promise<Group | null>
  createGroup: (name: string, myName: string) => Promise<string>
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

const IS_UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function createGroupsApi(client: AppClient): GroupsApi {
  return {
    // Sin filtro: la base de datos ya devuelve solo los grupos de quien pregunta
    listGroups: () => unwrap(client.from('groups').select('id, name').order('name')),

    getGroup: async (id) => {
      if (!IS_UUID.test(id)) return null
      const { data, error } = await client
        .from('groups')
        .select('id, name, players (id, user_id, display_name, is_active), group_admins (user_id)')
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
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es')),
      }
    },

    createGroup: (name, myName) =>
      unwrap(client.rpc('create_group', { group_name: name, member_name: myName })),
  }
}
