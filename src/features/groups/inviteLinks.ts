/** Para entrar en un grupo */
export const inviteUrl = (token: string) => `${location.origin}/unirse/${token}`

/** Para quedarse con una ficha que ya existe */
export const playerInviteUrl = (token: string) => `${location.origin}/ficha/${token}`

/** Sin número de teléfono: WhatsApp pregunta a qué chat enviarlo */
export const whatsAppUrl = (message: string, url: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`
