import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
  Settings,
} from '../../domain/types'

export interface AppBackup {
  version: 1
  exportedAt: number
  accounts: Account[]
  cooldowns: Cooldown[]
  groups: ModelGroup[]
  presets: PlanPreset[]
  settings: Settings
}

export function makeBackup(
  data: Omit<AppBackup, 'version' | 'exportedAt'>,
  now = Date.now(),
): AppBackup {
  return { version: 1, exportedAt: now, ...data }
}

export function parseBackup(
  raw: string,
): Omit<AppBackup, 'version' | 'exportedAt'> {
  const value: unknown = JSON.parse(raw)
  if (!value || typeof value !== 'object')
    throw new Error('This file is not a CatNap backup.')
  const backup = value as Partial<AppBackup>
  if (
    backup.version !== 1 ||
    !Array.isArray(backup.accounts) ||
    !Array.isArray(backup.cooldowns) ||
    !Array.isArray(backup.groups) ||
    !Array.isArray(backup.presets) ||
    !backup.settings
  )
    throw new Error('This backup is incomplete or uses an unsupported version.')
  const ids = new Set<string>()
  for (const item of backup.accounts) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id ||
      ids.has(item.id) ||
      typeof item.nickname !== 'string' ||
      !['free', 'pro', 'ultra'].includes(item.plan) ||
      !['tabby', 'grey', 'black', 'white', 'calico'].includes(item.coat) ||
      typeof item.archived !== 'boolean' ||
      !Number.isFinite(item.createdAt)
    )
      throw new Error('The backup contains an invalid account.')
    ids.add(item.id)
  }
  const groupIds = new Set<string>()
  for (const group of backup.groups) {
    if (
      !group ||
      typeof group.id !== 'string' ||
      !group.id ||
      groupIds.has(group.id) ||
      typeof group.name !== 'string' ||
      !Array.isArray(group.models) ||
      !group.models.every((m) => typeof m === 'string') ||
      !Number.isFinite(group.sortOrder) ||
      typeof group.hidden !== 'boolean'
    )
      throw new Error('The backup contains an invalid model group.')
    groupIds.add(group.id)
  }
  const cooldownIds = new Set<string>()
  for (const item of backup.cooldowns) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id ||
      cooldownIds.has(item.id) ||
      !ids.has(item.accountId) ||
      !groupIds.has(item.modelGroupId) ||
      !Number.isFinite(item.hitAt) ||
      !Number.isFinite(item.resetAt) ||
      !['exact', 'countdown', 'estimate'].includes(item.precision) ||
      !['active', 'cleared'].includes(item.state)
    )
      throw new Error('The backup contains an invalid cooldown.')
    cooldownIds.add(item.id)
  }
  const presetKeys = new Set<string>()
  for (const preset of backup.presets) {
    const key = preset ? `${preset.plan}:${preset.modelGroupId}` : ''
    if (
      !preset ||
      !['free', 'pro', 'ultra'].includes(preset.plan) ||
      !groupIds.has(preset.modelGroupId) ||
      presetKeys.has(key) ||
      !Number.isFinite(preset.cooldownMs) ||
      preset.cooldownMs <= 0
    )
      throw new Error('The backup contains an invalid plan preset.')
    presetKeys.add(key)
  }
  const settings = backup.settings
  if (
    !Number.isFinite(settings.notifyLeadMs) ||
    settings.notifyLeadMs < 0 ||
    !['system', 'light', 'dark'].includes(settings.theme) ||
    typeof settings.sound !== 'boolean' ||
    (settings.onboardingComplete !== undefined &&
      typeof settings.onboardingComplete !== 'boolean') ||
    (settings.haptics !== undefined && typeof settings.haptics !== 'boolean') ||
    (settings.quietHours !== undefined &&
      (!settings.quietHours ||
        typeof settings.quietHours !== 'object' ||
        !Number.isInteger(settings.quietHours.fromMin) ||
        !Number.isInteger(settings.quietHours.toMin) ||
        settings.quietHours.fromMin < 0 ||
        settings.quietHours.fromMin > 1439 ||
        settings.quietHours.toMin < 0 ||
        settings.quietHours.toMin > 1439))
  )
    throw new Error('The backup contains invalid settings.')
  return {
    accounts: backup.accounts,
    cooldowns: backup.cooldowns,
    groups: backup.groups,
    presets: backup.presets,
    settings: {
      ...settings,
      onboardingComplete: settings.onboardingComplete ?? true,
      haptics: settings.haptics ?? false,
    },
  }
}
