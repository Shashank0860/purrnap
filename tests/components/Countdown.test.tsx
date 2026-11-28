import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Countdown } from '../../src/components/Countdown'
import { formatRemaining } from '../../src/components/formatRemaining'
import { FakeClock } from '../../src/services/clock/FakeClock'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Countdown', () => {
  it('formats reset durations in readable units', () => {
    expect(formatRemaining(4 * 86_400_000 + 22 * 3_600_000)).toBe(
      '4d 22h 0m 0s',
    )
    expect(formatRemaining(0)).toBe('Ready now')
  })

  it('ticks from the injected clock without relying on the real clock', () => {
    vi.useFakeTimers()
    const clock = new FakeClock(1_000)
    render(<Countdown clock={clock} resetAt={4_000} />)
    expect(screen.getByRole('time')).toHaveTextContent('3s')

    act(() => {
      clock.advance(1_000)
      vi.advanceTimersByTime(1_000)
    })
    expect(screen.getByRole('time')).toHaveTextContent('2s')
  })
})
