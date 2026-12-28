import { useOutletContext } from 'react-router'
import type { Group, Member } from './api'

export interface GroupContext {
  group: Group
  me: Member | undefined
}

/** El grupo abierto y tu ficha en él. Solo dentro de `GroupLayout` */
export const useOpenGroup = () => useOutletContext<GroupContext>()
