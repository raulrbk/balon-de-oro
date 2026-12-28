const KEY = 'balon-de-oro-ultimo-grupo'

export const saveLastGroup = (id: string) => localStorage.setItem(KEY, id)
export const readLastGroup = () => localStorage.getItem(KEY)
