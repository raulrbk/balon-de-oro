import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import type { GroupsApi, Member } from './api'
import { GroupError, type GroupProblem } from './problems'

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

export function usePlayerInvite(memberId: string) {
  const api = useGroupsApi()
  return useQuery({
    queryKey: ['groups', 'player-invite', memberId],
    queryFn: () => api.getPlayerInvite(memberId),
  })
}

export function usePlayerInvitePreview(token: string) {
  const api = useGroupsApi()
  return useQuery({
    queryKey: ['player-invite-preview', token],
    queryFn: () => api.previewPlayerInvite(token),
  })
}

/**
 * Enlaces de las fotos de un grupo. Se reutilizan 50 de los 60 minutos que duran: pedirlos en cada
 * refresco haría parpadear las fotos y gastaría datos.
 */
export function usePhotoLinks(members: Member[]): Record<string, string> {
  const api = useGroupsApi()
  const paths = members.flatMap((member) => member.photoPath ?? []).sort()
  const { data } = useQuery({
    queryKey: ['photos', ...paths],
    queryFn: () => api.photoLinks(paths),
    enabled: paths.length > 0,
    staleTime: 50 * 60_000,
    placeholderData: keepPreviousData,
  })
  return data ?? {}
}

/** Otro admin se ha adelantado: lo que enseña la pantalla ya no vale */
const OUTDATED: GroupProblem[] = ['seasonOpen', 'seasonClosed', 'seasonNotLast']

/** Una escritura que, al terminar, refresca todo lo que se sabe de los grupos */
export function useGroupAction<Args extends unknown[], T>(action: (...args: Args) => Promise<T>) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['groups'] })
  return useMutation({
    mutationFn: (args: Args) => action(...args),
    onSuccess: refresh,
    onError: (error) => {
      if (error instanceof GroupError && OUTDATED.includes(error.problem)) return refresh()
    },
  })
}
