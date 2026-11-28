import { describe, expect, it } from 'vitest'
import { buildCooldown } from '../../src/domain/resetCalc'
import { DEFAULT_PLAN_PRESETS } from '../../src/domain/presets'

const now = new Date(2026, 4, 1, 12, 0).getTime()
const common = {
  id: 'cooldown-1',
  accountId: 'account-1',
  modelGroupId: 'claude-gpt-oss',
  now,
  plan: 'free' as const,
  presets: DEFAULT_PLAN_PRESETS,
}

describe('buildCooldown', () => {
  it('builds a countdown cooldown', () => {
    expect(
      buildCooldown({
        ...common,
        input: { mode: 'countdown', durationMs: 60_000 },
      }),
    ).toEqual({
      ok: true,
      value: {
        id: 'cooldown-1',
        accountId: 'account-1',
        modelGroupId: 'claude-gpt-oss',
        hitAt: now,
        resetAt: now + 60_000,
        precision: 'countdown',
        state: 'active',
      },
    })
  })

  it('builds an exact cooldown', () => {
    expect(
      buildCooldown({
        ...common,
        input: { mode: 'exact', resetAt: now + 120_000 },
      }),
    ).toMatchObject({
      ok: true,
      value: {
        hitAt: now,
        resetAt: now + 120_000,
        precision: 'exact',
        state: 'active',
      },
    })
  })

  it('builds an estimate from now', () => {
    expect(
      buildCooldown({ ...common, input: { mode: 'estimate' } }),
    ).toMatchObject({
      ok: true,
      value: {
        hitAt: now,
        resetAt: now + 5 * 3_600_000,
        precision: 'estimate',
        state: 'active',
      },
    })
  })

  it('uses the supplied earlier hit time for an estimate', () => {
    const hitAt = now - 30 * 60_000
    expect(
      buildCooldown({ ...common, input: { mode: 'estimate', hitAt } }),
    ).toMatchObject({
      ok: true,
      value: { hitAt, resetAt: hitAt + 5 * 3_600_000 },
    })
  })

  it('estimates Free Gemini 4 Hydrogen from hitAt plus seven days', () => {
    const hitAt = now - 30 * 60_000
    expect(
      buildCooldown({
        ...common,
        modelGroupId: 'gemini-4-hydrogen',
        input: { mode: 'estimate', hitAt },
      }),
    ).toMatchObject({
      ok: true,
      value: { hitAt, resetAt: hitAt + 7 * 86_400_000, precision: 'estimate' },
    })
  })

  it('rejects an exact reset in the past', () => {
    expect(
      buildCooldown({ ...common, input: { mode: 'exact', resetAt: now } }),
    ).toEqual({
      ok: false,
      error: 'in_past',
    })
  })

  it('reports a missing estimate preset', () => {
    expect(
      buildCooldown({
        ...common,
        modelGroupId: 'unknown-group',
        input: { mode: 'estimate' },
      }),
    ).toEqual({ ok: false, error: 'no_preset' })
  })
})
