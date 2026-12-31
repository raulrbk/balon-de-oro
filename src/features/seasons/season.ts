/** Cuánto vale cada cosa. 0 = no puntúa */
export interface Points {
  win: number
  draw: number
  goal: number
  assist: number
  cleanSheet: number
  mvp: number
  ownGoal: number
}

/** Lo que un admin puede cambiar */
export interface SeasonValues {
  name: string
  points: Points
  /** Porcentaje de partidos que hay que jugar para optar al premio */
  minAttendance: number
  votingHours: number
}

export interface Season extends SeasonValues {
  id: string
  startedAt: string
  /** null = abierta */
  closedAt: string | null
}

/** Cómo se cuenta cada cosa, en el orden en que se enseña */
export const POINT_TEXTS: { key: keyof Points; name: string; who: string }[] = [
  { key: 'win', name: 'Victoria', who: 'Todo el equipo, también los suplentes' },
  { key: 'draw', name: 'Empate', who: 'Los dos equipos, también los suplentes' },
  { key: 'goal', name: 'Gol', who: 'Quien lo marca' },
  { key: 'assist', name: 'Asistencia', who: 'Quien la da' },
  {
    key: 'cleanSheet',
    name: 'Portería a cero',
    who: 'El portero. Si el portero rota, todo el equipo',
  },
  { key: 'mvp', name: 'MVP', who: 'Quien gana la votación. Si empatan, todos' },
  { key: 'ownGoal', name: 'Gol en propia', who: 'Quien lo marca' },
]

export const openSeason = (seasons: Season[]) => seasons.find((season) => !season.closedAt)

export const pointsText = (points: number) =>
  `${points} ${Math.abs(points) === 1 ? 'punto' : 'puntos'}`

/** Un partido inventado, para ver de un vistazo si los valores tienen sentido */
export const exampleText = ({ win, goal, assist }: Points) =>
  `Ganas, marcas 2 goles y das 1 asistencia: ${pointsText(win + 2 * goal + assist)}.`

export const minimumText = (percent: number) =>
  percent === 0
    ? 'Para optar al premio basta con jugar un partido.'
    : `Para optar al premio hay que jugar al menos el ${percent}\u00a0% de los partidos.`

export const votingText = (hours: number) =>
  `Hay ${hours} ${hours === 1 ? 'hora' : 'horas'} para votar al MVP después de cada partido.`

export const dayText = (date: string) =>
  new Date(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
