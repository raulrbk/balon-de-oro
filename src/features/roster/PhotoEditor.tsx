import { useEffect, useState, type ChangeEvent } from 'react'
import ConfirmButton from '../../shared/ui/ConfirmButton'
import { Alert, Button, ChoiceLabel } from '../../shared/ui/controls'
import type { Member } from '../groups/api'
import { messageFor } from '../groups/problems'
import { useGroupAction, useGroupsApi } from '../groups/queries'
import { preparePhoto, type PreparedPhoto } from './preparePhoto'

interface Props {
  groupId: string
  player: Member
  /** La cara de alguien con cuenta solo la pone esa persona */
  canAdd: boolean
  /** Para verla en la carta antes de guardarla. `null` al terminar o cancelar */
  onPreview: (url: string | null) => void
}

type Step =
  | { name: 'idle' }
  | { name: 'preparing' }
  | { name: 'unreadable' }
  | { name: 'ready'; photo: PreparedPhoto; keepBackground: boolean }

export default function PhotoEditor({ groupId, player, canAdd, onPreview }: Props) {
  const api = useGroupsApi()
  const [step, setStep] = useState<Step>({ name: 'idle' })
  const save = useGroupAction(api.savePhoto)
  const remove = useGroupAction(api.removePhoto)
  const chosen =
    step.name === 'ready'
      ? step.keepBackground
        ? step.photo.full
        : (step.photo.cutout ?? step.photo.full)
      : null

  useEffect(() => {
    if (!chosen) return
    const url = URL.createObjectURL(chosen)
    onPreview(url)
    return () => {
      onPreview(null)
      URL.revokeObjectURL(url)
    }
  }, [chosen, onPreview])

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Vacío, para que elegir otra vez el mismo archivo también cuente como un cambio
    event.target.value = ''
    if (!file) return
    save.reset()
    setStep({ name: 'preparing' })
    try {
      const photo = await preparePhoto(file)
      setStep({ name: 'ready', photo, keepBackground: !photo.cutout || photo.faceFound === false })
    } catch {
      setStep({ name: 'unreadable' })
    }
  }

  if (step.name === 'preparing') {
    return (
      <p role="status" className="text-center">
        Preparando la foto… La primera vez tarda un poco más.
      </p>
    )
  }
  if (step.name === 'ready' && chosen) {
    return (
      <div className="flex flex-col gap-3">
        {step.photo.cutout && (
          <fieldset className="flex justify-center gap-2">
            <legend className="sr-only">Fondo de la foto</legend>
            {[false, true].map((keepBackground) => (
              <ChoiceLabel key={String(keepBackground)}>
                <input
                  type="radio"
                  name="fondo"
                  className="sr-only"
                  checked={step.keepBackground === keepBackground}
                  onChange={() => setStep({ ...step, keepBackground })}
                />
                {keepBackground ? 'Con fondo' : 'Sin fondo'}
              </ChoiceLabel>
            ))}
          </fieldset>
        )}
        {step.photo.faceFound === false && (
          <p role="status">
            No se ve bien la cara. Con una foto de frente y más cerca quedará mejor.
          </p>
        )}
        <Alert>{messageFor(save.error)}</Alert>
        <Button
          variant="primary"
          disabled={save.isPending}
          onClick={() =>
            save.mutate([groupId, player.id, chosen], {
              onSuccess: () => setStep({ name: 'idle' }),
            })
          }
        >
          {save.isPending ? 'Subiendo…' : 'Guardar foto'}
        </Button>
        <Button
          variant="secondary"
          disabled={save.isPending}
          onClick={() => setStep({ name: 'idle' })}
        >
          Cancelar
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Alert>
        {step.name === 'unreadable'
          ? 'No hemos podido abrir ese archivo. Elige una foto en JPG o PNG.'
          : messageFor(remove.error)}
      </Alert>
      <div className="flex flex-wrap justify-center gap-2">
        {canAdd && (
          <label className="flex min-h-12 cursor-pointer items-center rounded-control border-2 border-white px-4 font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-white">
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => void choose(event)}
            />
            {player.photoPath ? 'Cambiar foto' : 'Poner foto'}
          </label>
        )}
        {player.photoPath && (
          <ConfirmButton
            warning="La carta volverá a enseñar las iniciales. La foto se borra."
            confirmText="Sí, quitar"
            busy={remove.isPending}
            onConfirm={() => remove.mutate([player.id])}
          >
            Quitar foto
          </ConfirmButton>
        )}
      </div>
    </div>
  )
}
