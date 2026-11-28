import { getPresetMs } from './presets'
import type { Cooldown, Plan, PlanPreset, Result } from './types'

export type CooldownInput =
  | { mode: 'countdown'; durationMs: number }
  | { mode: 'exact'; resetAt: number }
  | { mode: 'estimate'; hitAt?: number }

export interface BuildCooldownArgs {
  id: string
  accountId: string
  modelGroupId: string
  input: CooldownInput
  now: number
  plan: Plan
  presets: PlanPreset[]
  note?: string
}

export function buildCooldown(
  args: BuildCooldownArgs,
): Result<Cooldown, 'in_past' | 'no_preset'> {
  let hitAt = args.now
  let resetAt: number

  switch (args.input.mode) {
    case 'countdown':
      resetAt = args.now + args.input.durationMs
      if (!Number.isFinite(resetAt) || resetAt <= args.now) {
        return { ok: false, error: 'in_past' }
      }
      break
    case 'exact':
      resetAt = args.input.resetAt
      if (!Number.isFinite(resetAt) || resetAt <= args.now) {
        return { ok: false, error: 'in_past' }
      }
      break
    case 'estimate': {
      hitAt = args.input.hitAt ?? args.now
      const preset = getPresetMs(args.presets, args.plan, args.modelGroupId)
      if (preset === undefined) return { ok: false, error: 'no_preset' }
      resetAt = hitAt + preset
      break
    }
  }

  const cooldown: Cooldown = {
    id: args.id,
    accountId: args.accountId,
    modelGroupId: args.modelGroupId,
    hitAt,
    resetAt,
    precision: args.input.mode === 'countdown' ? 'countdown' : args.input.mode,
    state: 'active',
  }
  if (args.note !== undefined) cooldown.note = args.note
  return { ok: true, value: cooldown }
}
