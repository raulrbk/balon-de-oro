import { useSyncExternalStore } from 'react'

function subscribe(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

/** La caja existe siempre, aunque vacía: así los lectores de pantalla anuncian el cambio */
export default function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)

  return (
    <div role="status" className="fixed inset-x-0 bottom-0 z-10">
      {!online && (
        <p className="bg-tinta px-4 py-3 text-center font-semibold">
          Sin conexión. Seguirás dentro y todo volverá al recuperar la red.
        </p>
      )}
    </div>
  )
}
