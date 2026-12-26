import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-4xl">Esta página no existe</h1>
      <p>Puede que el enlace esté mal copiado o que ya no sirva.</p>
      <Link
        to="/"
        className="flex min-h-12 items-center justify-center rounded-control bg-papel font-bold text-tinta"
      >
        Ir al inicio
      </Link>
    </main>
  )
}
