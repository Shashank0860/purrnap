import { describe, expect, it } from 'vitest'
import { parseDuration } from '../../src/domain/duration'

describe('parseDuration', () => {
  it.each([
    ['5h', 18_000_000],
    ['45m', 2_700_000],
    ['90s', 90_000],
    ['1d', 86_400_000],
    ['2H 30M', 9_000_000],
    ['4d 22h', 424_800_000],
    ['3 days, 5 hours', 277_200_000],
    ['113h0m4s', 406_804_000],
  ])('%s parses to %i milliseconds', (input, expected) => {
    expect(parseDuration(input)).toEqual({ ok: true, value: expected })
  })

  it.each([
    ['5', 'no_unit'],
    ['0h', 'zero'],
    ['-5h', 'invalid'],
    ['abc', 'invalid'],
    ['1.5h', 'invalid'],
    ['5h 5h', 'invalid'],
    ['', 'empty'],
    ['   ', 'empty'],
  ] as const)('%j returns %s', (input, error) => {
    expect(parseDuration(input)).toEqual({ ok: false, error })
  })
})
