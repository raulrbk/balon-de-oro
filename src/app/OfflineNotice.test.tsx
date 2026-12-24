import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import OfflineNotice from './OfflineNotice'

function setOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
  act(() => void window.dispatchEvent(new Event(online ? 'online' : 'offline')))
}

afterEach(() => vi.restoreAllMocks())

test('con conexión no dice nada', () => {
  render(<OfflineNotice />)
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

test('avisa al perder la conexión y desaparece al volver', () => {
  render(<OfflineNotice />)

  setOnline(false)
  expect(screen.getByRole('status')).toHaveTextContent('Sin conexión')

  setOnline(true)
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})
