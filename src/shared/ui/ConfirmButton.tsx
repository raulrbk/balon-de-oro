import { useEffect, useRef, useState } from 'react'
import { Button } from './controls'

interface Props {
  /** Texto del botón. Con `label`, los lectores de pantalla oyen algo más concreto */
  children: string
  label?: string
  /** Qué va a pasar, en una frase */
  warning: string
  confirmText: string
  busy: boolean
  onConfirm: () => void
}

/** Botón que pide confirmación en el mismo sitio, sin ventanas que tapen la pantalla */
export default function ConfirmButton(props: Props) {
  const [asking, setAsking] = useState(false)
  const confirm = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (asking) confirm.current?.focus()
  }, [asking])

  if (!asking) {
    return (
      <Button
        variant="secondary"
        aria-label={props.label}
        disabled={props.busy}
        onClick={() => setAsking(true)}
      >
        {props.children}
      </Button>
    )
  }
  return (
    <div
      role="group"
      aria-label={props.label ?? props.children}
      className="flex w-full flex-col gap-3 rounded-control bg-tinta p-4"
    >
      <p>{props.warning}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={confirm}
          variant="primary"
          onClick={() => {
            setAsking(false)
            props.onConfirm()
          }}
        >
          {props.confirmText}
        </Button>
        <Button variant="secondary" onClick={() => setAsking(false)}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}
