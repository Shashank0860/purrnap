import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PwaExperience } from '../../src/features/pwa/PwaExperience'
import {
  signalOfflineReady,
  signalUpdateAvailable,
  updateServiceWorkerMock,
} from '../stubs/pwaRegisterReact'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  sessionStorage.clear()
})
beforeEach(() => {
  updateServiceWorkerMock.mockClear()
})

describe('PWA experience', () => {
  it('shows offline status and a brief online return message', () => {
    render(<PwaExperience />)
    act(() => window.dispatchEvent(new Event('offline')))
    expect(
      screen.getByText(/Offline · your local cats are still here/),
    ).toBeInTheDocument()
    act(() => window.dispatchEvent(new Event('online')))
    expect(screen.getByText('Back online')).toBeInTheDocument()
  })

  it('offers the browser install prompt and hides installation when accepted', async () => {
    render(<PwaExperience />)
    const prompt = new Event('beforeinstallprompt', {
      cancelable: true,
    }) as Event & {
      prompt: () => Promise<void>
      userChoice: Promise<{
        outcome: 'accepted' | 'dismissed'
        platform: string
      }>
    }
    prompt.prompt = vi.fn(async () => undefined)
    prompt.userChoice = Promise.resolve({
      outcome: 'accepted',
      platform: 'web',
    })
    act(() => window.dispatchEvent(prompt))
    fireEvent.click(screen.getByRole('button', { name: 'Install CatNap' }))
    expect(await screen.findByText('Installed')).toBeInTheDocument()
    expect(prompt.prompt).toHaveBeenCalledOnce()
    expect(
      screen.queryByRole('button', { name: 'Install CatNap' }),
    ).not.toBeInTheDocument()
  })

  it('asks before activating an available update and reports offline readiness', async () => {
    render(<PwaExperience />)
    act(() => signalUpdateAvailable())
    fireEvent.click(screen.getByRole('button', { name: 'Update and reload' }))
    await waitFor(() =>
      expect(updateServiceWorkerMock).toHaveBeenCalledWith(true),
    )
    act(() => signalOfflineReady())
    expect(
      screen.getByText('CatNap is ready to open offline'),
    ).toBeInTheDocument()
  })
})
