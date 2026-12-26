import type { ComponentProps } from 'react'
import type { AuthProblem } from './problems'
import { PROBLEM_MESSAGES } from './problems'

const VARIANTS = {
  primary: 'bg-papel text-tinta',
  secondary: 'border-2 border-white text-white',
  link: 'text-white underline underline-offset-4',
}

export function Button({
  variant,
  className = '',
  ...props
}: ComponentProps<'button'> & { variant: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-control px-4 font-bold disabled:cursor-default ${VARIANTS[variant]} ${className}`}
    />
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

export function Problem({ id, problem }: { id?: string; problem: AuthProblem | null }) {
  if (!problem) return null
  return (
    <p id={id} role="alert" className="rounded-control bg-tinta px-4 py-3 font-semibold">
      {PROBLEM_MESSAGES[problem]}
    </p>
  )
}
