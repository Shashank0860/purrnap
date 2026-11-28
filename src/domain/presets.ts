import type { ModelGroup, Plan, PlanPreset } from './types'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

export const DEFAULT_MODEL_GROUPS: ModelGroup[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    models: ['Gemini 4 Hydrogen (Medium)'],
    sortOrder: 0,
    hidden: false,
  },
  {
    id: 'gemini-3-8-flash',
    name: 'Gemini 3.8 Flash',
    models: ['Gemini 3.8 Flash (Medium)'],
    sortOrder: 1,
    hidden: false,
  },
  {
    id: 'claude-gpt-oss',
    name: 'Claude + GPT-OSS',
    models: [
      'Claude Sonnet 4.6 (Thinking)',
      'Claude Opus 4.6 (Thinking)',
      'GPT-OSS 120B (Medium)',
    ],
    sortOrder: 2,
    hidden: false,
  },
]

// These editable values are estimates from personal notes, not guaranteed provider limits.
export const DEFAULT_PLAN_PRESETS: PlanPreset[] = [
  { plan: 'free', modelGroupId: 'gemini-4-hydrogen', cooldownMs: 7 * DAY_MS },
  { plan: 'free', modelGroupId: 'gemini-3-8-flash', cooldownMs: 7 * DAY_MS },
  { plan: 'free', modelGroupId: 'claude-gpt-oss', cooldownMs: 5 * HOUR_MS },
  { plan: 'pro', modelGroupId: 'gemini-4-hydrogen', cooldownMs: 5 * HOUR_MS },
  { plan: 'pro', modelGroupId: 'gemini-3-8-flash', cooldownMs: 5 * HOUR_MS },
  { plan: 'pro', modelGroupId: 'claude-gpt-oss', cooldownMs: 5 * HOUR_MS },
  { plan: 'ultra', modelGroupId: 'gemini-4-hydrogen', cooldownMs: 5 * HOUR_MS },
  { plan: 'ultra', modelGroupId: 'gemini-3-8-flash', cooldownMs: 5 * HOUR_MS },
  { plan: 'ultra', modelGroupId: 'claude-gpt-oss', cooldownMs: 5 * HOUR_MS },
]

export function getPresetMs(
  presets: PlanPreset[],
  plan: Plan,
  modelGroupId: string,
): number | undefined {
  return presets.find(
    (preset) => preset.plan === plan && preset.modelGroupId === modelGroupId,
  )?.cooldownMs
}
