import { describe, expect, it, vi } from 'vitest'
import { FakeClock } from '../../src/services/clock/FakeClock'
import { SystemClock } from '../../src/services/clock/SystemClock'

describe('clocks', () => {
  it('reads and updates the fake clock', () => {
    const clock = new FakeClock(1_000)
    expect(clock.now()).toBe(1_000)
    clock.advance(250)
    expect(clock.now()).toBe(1_250)
    clock.set(2_000)
    expect(clock.now()).toBe(2_000)
  })

  it('returns epoch milliseconds from the system clock', () => {
    const expected = 1_777_000_000_000
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(expected)
    expect(new SystemClock().now()).toBe(expected)
    nowSpy.mockRestore()
  })
})
