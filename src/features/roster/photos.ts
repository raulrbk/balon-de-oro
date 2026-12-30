import type { AppClient } from '../../shared/lib/supabase'
import { GroupError, toGroupError } from '../groups/problems'

const EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
}

const bucket = (client: AppClient) => client.storage.from('fotos')

/** Sube la foto y la pone en la ficha. La anterior se borra al final, cuando ya no se usa */
export async function savePhoto(client: AppClient, groupId: string, playerId: string, photo: Blob) {
  // Un nombre nuevo cada vez: así ningún móvil enseña la anterior por tenerla guardada
  const path = `${groupId}/${playerId}/${crypto.randomUUID()}.${EXTENSIONS[photo.type] ?? 'jpg'}`
  const upload = await bucket(client).upload(path, photo, { contentType: photo.type })
  if (upload.error) {
    // Sin código de respuesta no se ha llegado al servidor
    const answered = 'statusCode' in upload.error && upload.error.statusCode
    throw new GroupError(answered ? 'photoFailed' : 'offline')
  }

  const { data: previous, error } = await client.rpc('set_player_photo', {
    target_player: playerId,
    photo: path,
  })
  // Si falla el borrado queda un archivo suelto y pequeño. No es motivo para dar un error
  if (error) {
    await bucket(client).remove([path])
    throw toGroupError(error)
  }
  if (previous) await bucket(client).remove([previous])
}

export async function removePhoto(client: AppClient, playerId: string) {
  const { data: previous, error } = await client.rpc('clear_player_photo', {
    target_player: playerId,
  })
  if (error) throw toGroupError(error)
  if (previous) await bucket(client).remove([previous])
}
