import { useCallback, useEffect, useState, type KeyboardEvent } from 'react'
import { Alert, Button, ChoiceLabel } from '../../shared/ui/controls'
import { PHOTO_AREA } from '../../shared/ui/photoArea'
import PlayerCard from '../../shared/ui/PlayerCard'
import { applyGesture, sizeLimits, type Gesture, type Size, type Square } from './framing'
import type { PreparedPhoto, RenderedPhoto, Version } from './preparePhoto'
import { useDragAndPinch } from './useDragAndPinch'

interface Props {
  photo: PreparedPhoto
  card: { name: string; position: string | undefined }
  saving: boolean
  problem: string | null
  onSave: (photo: Blob) => void
  onCancel: () => void
}

/** Se espera un momento quieto antes de recortar: en un móvil lento frenaría el movimiento */
const SETTLE_MS = 150

const CENTRE = { x: 0.5, y: 0.5 }
const ARROWS: Record<string, { dx: number; dy: number }> = {
  ArrowUp: { dx: 0, dy: -0.03 },
  ArrowDown: { dx: 0, dy: 0.03 },
  ArrowLeft: { dx: -0.03, dy: 0 },
  ArrowRight: { dx: 0.03, dy: 0 },
}

/** Dónde cae la foto entera para que en el hueco se vea ese cuadrado */
function placement({ x, y, size }: Square, photo: Size) {
  const scale = PHOTO_AREA.size / size
  return {
    x: PHOTO_AREA.x - x * scale,
    y: PHOTO_AREA.y - y * scale,
    width: photo.width * scale,
    height: photo.height * scale,
  }
}

export default function PhotoAdjuster({ photo, card, saving, problem, onSave, onCancel }: Props) {
  // Sin una cara clara el recorte suele salir mal, así que se propone la foto entera
  const [version, setVersion] = useState<Version>(
    photo.canCut && photo.faceFound !== false ? 'cutout' : 'full',
  )
  /** `null` mientras valga el encuadre de la app */
  const [moved, setMoved] = useState<Square | null>(null)
  const [final, setFinal] = useState<(RenderedPhoto & { square: Square; version: Version }) | null>(
    null,
  )
  const [failed, setFailed] = useState(false)
  const whole = photo.whole[version]
  const showWhole = useCallback(
    (image: SVGImageElement) => {
      const url = URL.createObjectURL(whole)
      image.setAttribute('href', url)
      return () => URL.revokeObjectURL(url)
    },
    [whole],
  )

  const start = photo.start[version]
  const square = moved ?? start
  const limits = sizeLimits(photo.size, start)
  const ready = final?.square === square && final.version === version ? final : null

  const gesture = (change: Partial<Gesture>) => {
    if (saving) return
    setMoved((current) =>
      applyGesture(
        current ?? start,
        { dx: 0, dy: 0, scale: 1, at: CENTRE, ...change },
        photo.size,
        limits,
      ),
    )
  }
  const { held, handlers } = useDragAndPinch(gesture)

  useEffect(() => {
    if (held) return
    let current = true
    const timer = setTimeout(() => {
      photo.render(square, version).then(
        (result) => {
          if (!current) return URL.revokeObjectURL(result.url)
          setFailed(false)
          setFinal({ ...result, square, version })
        },
        () => current && setFailed(true),
      )
    }, SETTLE_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [photo, square, version, held])

  useEffect(() => {
    if (final) return () => URL.revokeObjectURL(final.url)
  }, [final])

  function pressKey(event: KeyboardEvent) {
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    gesture(step)
  }

  // En escala de proporciones: cada paso de la barra amplía lo mismo
  const range = Math.log(limits.max / limits.min)
  const zoom = Math.round((Math.log(limits.max / square.size) / range) * 100)

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        tabIndex={0}
        aria-label="Encuadre de la foto. Muévela con las flechas"
        onKeyDown={pressKey}
        {...handlers}
        className="mx-auto w-56 cursor-grab touch-none rounded-control select-none active:cursor-grabbing"
      >
        <PlayerCard
          {...card}
          className="pointer-events-none block w-full"
          photo={
            <>
              {/* Dos capas: así no parpadea al pasar de la foto que se mueve a la definitiva */}
              <image
                ref={showWhole}
                {...placement(square, photo.size)}
                preserveAspectRatio="none"
                visibility={ready ? 'hidden' : 'visible'}
              />
              {ready && (
                <image
                  href={ready.url}
                  x={PHOTO_AREA.x}
                  y={PHOTO_AREA.y}
                  width={PHOTO_AREA.size}
                  height={PHOTO_AREA.size}
                />
              )}
            </>
          }
        />
      </div>
      <p className="text-center">Mueve la foto con el dedo. Con dos, la amplías.</p>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        Tamaño
        <input
          type="range"
          min={0}
          max={100}
          value={zoom}
          disabled={saving}
          onChange={(event) => {
            const size = limits.max / Math.exp((Number(event.target.value) / 100) * range)
            gesture({ scale: square.size / size })
          }}
          className="h-11 flex-1 accent-papel"
        />
      </label>
      {photo.canCut && (
        <fieldset className="flex justify-center gap-2">
          <legend className="sr-only">Fondo de la foto</legend>
          {(['cutout', 'full'] as const).map((option) => (
            <ChoiceLabel key={option}>
              <input
                type="radio"
                name="fondo"
                className="sr-only"
                checked={version === option}
                disabled={saving}
                onChange={() => setVersion(option)}
              />
              {option === 'full' ? 'Con fondo' : 'Sin fondo'}
            </ChoiceLabel>
          ))}
        </fieldset>
      )}
      {photo.faceFound === false && (
        <p role="status">
          No se ve bien la cara. Con una foto de frente y más cerca quedará mejor.
        </p>
      )}
      <Alert>
        {failed ? 'No hemos podido preparar la foto así. Muévela un poco o elige otra.' : problem}
      </Alert>
      <Button
        variant="primary"
        disabled={saving || !ready}
        onClick={() => ready && onSave(ready.blob)}
      >
        {saving ? 'Subiendo…' : 'Guardar foto'}
      </Button>
      {moved && (
        <Button variant="secondary" disabled={saving} onClick={() => setMoved(null)}>
          Volver a centrarla
        </Button>
      )}
      <Button variant="secondary" disabled={saving} onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  )
}
