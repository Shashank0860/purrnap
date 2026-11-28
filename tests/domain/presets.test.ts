import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MODEL_GROUPS,
  DEFAULT_PLAN_PRESETS,
  getPresetMs,
} from '../../src/domain/presets'

describe('default presets', () => {
  it('defines all model groups with stable ids and visible defaults', () => {
    expect(DEFAULT_MODEL_GROUPS.map((group) => group.id)).toEqual([
      'gemini-4-hydrogen',
      'gemini-3-8-flash',
      'claude-gpt-oss',
    ])
    expect(DEFAULT_MODEL_GROUPS.map((group) => group.hidden)).toEqual([
      false,
      false,
      false,
    ])
    expect(DEFAULT_MODEL_GROUPS[0]).toMatchObject({
      name: 'Gemini 4 Hydrogen',
      models: ['Gemini 4 Hydrogen (Medium)'],
      sortOrder: 0,
    })
    expect(DEFAULT_MODEL_GROUPS[1]).toMatchObject({
      name: 'Gemini 3.8 Flash',
      models: ['Gemini 3.8 Flash (Medium)'],
      sortOrder: 1,
    })
    expect(DEFAULT_MODEL_GROUPS[2]).toMatchObject({
      name: 'Claude + GPT-OSS',
      models: [
        'Claude Sonnet 4.6 (Thinking)',
        'Claude Opus 4.6 (Thinking)',
        'GPT-OSS 120B (Medium)',
      ],
      sortOrder: 2,
    })
  })

  it('returns the expected estimates and undefined for an unknown group', () => {
    expect(getPresetMs(DEFAULT_PLAN_PRESETS, 'free', 'gemini-4-hydrogen')).toBe(
      7 * 86_400_000,
    )
    expect(getPresetMs(DEFAULT_PLAN_PRESETS, 'free', 'claude-gpt-oss')).toBe(
      5 * 3_600_000,
    )
    expect(getPresetMs(DEFAULT_PLAN_PRESETS, 'pro', 'claude-gpt-oss')).toBe(
      5 * 3_600_000,
    )
    expect(
      getPresetMs(DEFAULT_PLAN_PRESETS, 'free', 'unknown-group'),
    ).toBeUndefined()
    expect(
      getPresetMs(
        DEFAULT_PLAN_PRESETS.filter(
          (preset) => preset.modelGroupId !== 'claude-gpt-oss',
        ),
        'free',
        'claude-gpt-oss',
      ),
    ).toBeUndefined()
  })
})
