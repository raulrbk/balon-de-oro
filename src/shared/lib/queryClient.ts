import { QueryClient } from '@tanstack/react-query'

const MAX_RETRIES = 2

/** Con código, ha contestado la base de datos. Sin código, no se ha llegado a ella */
export function shouldRetry(failures: number, error: object): boolean {
  const answered = 'code' in error && Boolean(error.code)
  return !answered && failures < MAX_RETRIES
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // Los datos cambian poco. Al volver a la app se refrescan si tienen más de 30 s
      queries: { retry: shouldRetry, staleTime: 30_000 },
      // Una escritura no se repite sola: podría hacerse dos veces
      mutations: { retry: false },
    },
  })
}
