import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vacía la pantalla entre tests. Testing Library solo lo hace sola con los globales activados
afterEach(cleanup)
