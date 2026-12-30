export const POSITIONS = ['GK', 'DEF', 'MID', 'FWD'] as const
export type Position = (typeof POSITIONS)[number]

/** Los nombres son de la zona y no de la persona: valen igual para todo el mundo */
export const POSITION_NAMES: Record<Position, { short: string; name: string }> = {
  GK: { short: 'POR', name: 'Portería' },
  DEF: { short: 'DEF', name: 'Defensa' },
  MID: { short: 'MED', name: 'Medio campo' },
  FWD: { short: 'DEL', name: 'Delantera' },
}
