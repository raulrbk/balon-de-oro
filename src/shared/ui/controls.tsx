import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'

const VARIANTS = {
  primary: 'bg-papel text-tinta',
  secondary: 'border-2 border-white text-white',
  link: 'text-white underline underline-offset-4',
}
type Variant = keyof typeof VARIANTS

const look = (variant: Variant, className = '') =>
  `flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-control px-4 font-bold disabled:cursor-default ${VARIANTS[variant]} ${className}`

export function Button({
  variant,
  className,
  ...props
}: ComponentProps<'button'> & { variant: Variant }) {
  return <button type="button" {...props} className={look(variant, className)} />
}

export function ButtonLink({
  variant,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant: Variant }) {
  return <Link {...props} className={look(variant, className)} />
}

/** Para salir de la app. Dentro de ella se usa `ButtonLink` */
export function ButtonAnchor({
  variant,
  className,
  children,
  ...props
}: ComponentProps<'a'> & { variant: Variant }) {
  return (
    <a {...props} className={look(variant, className)}>
      {children}
    </a>
  )
}

export function TextField({
  label,
  id,
  problem,
  className = '',
  ...props
}: ComponentProps<'input'> & { label: string; id: string; problem: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={problem}
        aria-describedby={problem ? `${id}-problema` : undefined}
        {...props}
        className={`min-h-12 rounded-control bg-papel px-4 text-tinta ${className}`}
      />
    </div>
  )
}

/** Etiqueta con aspecto de pestaña para un `radio` oculto que lleva dentro */
export function ChoiceLabel({ children }: { children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center rounded-control bg-noche px-3 font-semibold has-checked:bg-papel has-checked:text-tinta has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-white">
      {children}
    </label>
  )
}

/** Aviso de que algo ha ido mal y qué hacer. No enseña nada si no hay mensaje */
export function Alert({ id, children }: { id?: string; children: ReactNode }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="rounded-control bg-tinta px-4 py-3 font-semibold">
      {children}
    </p>
  )
}

/** Columna centrada con los márgenes de design.md */
export function Page({ children, centered }: { children: ReactNode; centered?: boolean }) {
  return (
    <main
      className={`mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8 ${centered ? 'justify-center' : ''}`}
    >
      {children}
    </main>
  )
}
