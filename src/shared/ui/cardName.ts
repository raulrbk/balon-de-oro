const ONE_LINE = 11
const PER_LINE = 15

const cut = (text: string) => (text.length > PER_LINE ? `${text.slice(0, PER_LINE - 1)}…` : text)

/** Reparte el nombre para que quepa en el peto: una línea grande o dos más pequeñas */
export function fitName(name: string): { lines: string[]; size: number } {
  if (name.length <= ONE_LINE) return { lines: [name], size: 18 }

  // De todos los sitios donde se puede partir, el que deja las dos mitades más parecidas
  const words = name.split(' ')
  const halves = words
    .slice(1)
    .map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')] as const)
    .sort((a, b) => Math.abs(a[0].length - a[1].length) - Math.abs(b[0].length - b[1].length))
  return { lines: (halves[0] ?? [name]).map(cut), size: 13 }
}
