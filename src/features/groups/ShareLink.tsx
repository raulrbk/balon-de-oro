import { useState } from 'react'
import { Button, ButtonAnchor } from '../../shared/ui/controls'
import { whatsAppUrl } from './inviteLinks'

const day = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' })

interface Props {
  /** Texto del botón de WhatsApp */
  action: string
  message: string
  url: string
  expiresAt: string
  note: string
}

export default function ShareLink({ action, message, url, expiresAt, note }: Props) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <section className="flex flex-col gap-3">
      {/* Un enlace de verdad, y no abrir una ventana desde código: Safari la bloquearía */}
      <ButtonAnchor
        variant="primary"
        href={whatsAppUrl(message, url)}
        target="_blank"
        rel="noreferrer"
      >
        {action}
      </ButtonAnchor>
      <Button variant="secondary" onClick={() => void copyLink()}>
        {copy === 'copied' ? 'Enlace copiado' : 'Copiar enlace'}
      </Button>
      {copy === 'failed' && (
        <p className="break-all">Tu navegador no deja copiar. Selecciona el enlace: {url}</p>
      )}
      <p>
        Caduca el {day.format(new Date(expiresAt))}. {note}
      </p>
    </section>
  )
}
