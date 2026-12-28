import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import type { GroupsApi } from './api'

export const GroupsContext = createContext<GroupsApi | null>(null)

export function useGroupsApi(): GroupsApi {
  const api = useContext(GroupsContext)
  if (!api) throw new Error('useGroupsApi necesita un GroupsContext por encima')
  return api
}

export function useGroups() {
  const api = useGroupsApi()
  return useQuery({ queryKey: ['groups'], queryFn: api.listGroups })
}

export function useGroup(id: string) {
  const api = useGroupsApi()
  return useQuery({ queryKey: ['groups', id], queryFn: () => api.getGroup(id) })
}

export function useInvite(groupId: string) {
  const api = useGroupsApi()
  return useQuery({
    queryKey: ['groups', groupId, 'invite'],
    queryFn: () => api.getInvite(groupId),
  })
}

export function useInvitePreview(token: string) {
  const api = useGroupsApi()
  return useQuery({
    queryKey: ['groups', 'preview', token],
    queryFn: () => api.previewInvite(token),
  })
}

/** Una escritura que, al terminar, refresca todo lo que se sabe de los grupos */
export function useGroupAction<Args extends unknown[], T>(action: (...args: Args) => Promise<T>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (args: Args) => action(...args),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['groups'] }),
  })
}
