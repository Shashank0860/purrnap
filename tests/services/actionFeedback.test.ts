import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Capacitor } from '@capacitor/core'

const { impactMock } = vi.hoisted(() => ({ impactMock: vi.fn() }))
vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: impactMock },
  ImpactStyle: { Light: 'LIGHT' },
}))

beforeEach(() => {
  vi.resetModules()
  impactMock.mockClear()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('playActionFeedback', () => {
  it('does not create audio when sound is disabled', async () => {
    const audioContext = vi.fn()
    vi.stubGlobal('AudioContext', audioContext)
    const { playActionFeedback } = await import(
      '../../src/services/feedback/actionFeedback'
    )

    await playActionFeedback(false)

    expect(audioContext).not.toHaveBeenCalled()
  })

  it('gracefully handles audio APIs that throw', async () => {
    const audioContext = vi.fn(function AudioContextConstructor() {
      throw new Error('Audio is unavailable')
    })
    vi.stubGlobal('AudioContext', audioContext)
    const { playActionFeedback } = await import(
      '../../src/services/feedback/actionFeedback'
    )

    await expect(playActionFeedback(true)).resolves.toBeUndefined()
    expect(audioContext).toHaveBeenCalledOnce()
  })

  it('does not trigger haptics on web', async () => {
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web')
    const { playActionFeedback } = await import(
      '../../src/services/feedback/actionFeedback'
    )

    await playActionFeedback(false, true)

    expect(impactMock).not.toHaveBeenCalled()
  })
})
