import { useRef, useState, type PointerEvent } from 'react'
import { CARD_WIDTH, PHOTO_AREA } from '../../shared/ui/photoArea'
import type { Gesture } from './framing'

interface Point {
  x: number
  y: number
}

/** El centro de los dedos y cuánto se separan de él */
function summary(points: Point[]) {
  const x = points.reduce((sum, p) => sum + p.x, 0) / points.length
  const y = points.reduce((sum, p) => sum + p.y, 0) / points.length
  const spread = points.reduce((sum, p) => sum + Math.hypot(p.x - x, p.y - y), 0) / points.length
  return { x, y, spread }
}

/** Un dedo o el ratón mueven la foto de la carta; dos dedos, además, la amplían */
export function useDragAndPinch(onGesture: (gesture: Gesture) => void) {
  const fingers = useRef(new Map<number, Point>())
  const [held, setHeld] = useState(false)

  function down(event: PointerEvent) {
    if (event.button !== 0) return
    // Así el ratón sigue moviendo la foto aunque se salga de la carta
    event.currentTarget.setPointerCapture(event.pointerId)
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    setHeld(true)
  }

  function move(event: PointerEvent) {
    if (!fingers.current.has(event.pointerId)) return
    const before = summary([...fingers.current.values()])
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const after = summary([...fingers.current.values()])

    const card = event.currentTarget.getBoundingClientRect()
    const unit = card.width / CARD_WIDTH
    const side = PHOTO_AREA.size * unit
    onGesture({
      dx: (after.x - before.x) / side,
      dy: (after.y - before.y) / side,
      scale: before.spread > 0 && after.spread > 0 ? after.spread / before.spread : 1,
      at: {
        x: (before.x - card.left - PHOTO_AREA.x * unit) / side,
        y: (before.y - card.top - PHOTO_AREA.y * unit) / side,
      },
    })
  }

  function up(event: PointerEvent) {
    fingers.current.delete(event.pointerId)
    setHeld(fingers.current.size > 0)
  }

  return {
    held,
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: up,
    },
  }
}
