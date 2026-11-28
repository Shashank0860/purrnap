import { describe, expect, it } from 'vitest'
import { parseExactTime } from '../../src/domain/exactTime'

const now = new Date(2026, 4, 1, 0, 0).getTime()

describe('parseExactTime', () => {
  it.each([
    [
      '5/21/2026, 5:29:42 PM',
      new Date(2026, 4, 21, 17, 29, 42).getTime(),
      false,
    ],
    ['21/05/2026 17:29', new Date(2026, 4, 21, 17, 29).getTime(), false],
    ['5/6/2026, 9:00 AM', new Date(2026, 4, 6, 9, 0).getTime(), true],
    ['5/21/2026 12:00 AM', new Date(2026, 4, 21, 0, 0).getTime(), false],
    ['5/21/2026 12:00 PM', new Date(2026, 4, 21, 12, 0).getTime(), false],
  ])('%s parses to the expected local time', (input, ms, ambiguous) => {
    expect(parseExactTime(input, now)).toEqual({
      ok: true,
      value: { ms, ambiguous },
    })
  })

  it.each([
    ['2/30/2026 10:00', 'invalid'],
    ['25/25/2026 10:00', 'invalid'],
    ['4/20/2026, 10:00 AM', 'in_past'],
    ['', 'empty'],
  ] as const)('%j returns %s', (input, error) => {
    expect(parseExactTime(input, now)).toEqual({ ok: false, error })
  })
})
