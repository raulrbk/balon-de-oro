export const inviteUrl = (token: string) => `${location.origin}/unirse/${token}`

/** Sin número de teléfono: WhatsApp pregunta a qué chat enviarlo */
export function whatsAppUrl(groupName: string, token: string) {
  const text = `Únete a ${groupName} en Balón de Oro: ${inviteUrl(token)}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
