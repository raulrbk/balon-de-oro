import type { UseQueryResult } from '@tanstack/react-query'
import { Alert, Button, Page } from '../../shared/ui/controls'
import { messageFor, PROBLEM_MESSAGES } from './problems'

/** Lo que se enseña mientras una consulta no tiene datos: cargando, sin red o con un fallo */
export default function QueryState({ query }: { query: UseQueryResult<unknown> }) {
  // Sin red, React Query espera en lugar de fallar. Hay que decirlo o parecería colgada
  const waitingForNetwork = query.fetchStatus === 'paused'
  if (query.isPending && !waitingForNetwork) {
    return (
      <Page centered>
        <p role="status" className="text-center">
          Cargando…
        </p>
      </Page>
    )
  }
  return (
    <Page centered>
      <Alert>{waitingForNetwork ? PROBLEM_MESSAGES.offline : messageFor(query.error)}</Alert>
      <Button variant="secondary" onClick={() => void query.refetch()}>
        Reintentar
      </Button>
    </Page>
  )
}
