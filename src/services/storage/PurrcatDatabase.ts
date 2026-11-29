import Dexie, { type Table } from 'dexie'
import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
  Settings,
} from '../../domain/types'

export const PURRCAT_DATABASE_NAME = 'purrcat-local'
export const SETTINGS_RECORD_ID = 'default'

export const DEFAULT_SETTINGS: Settings = {
  notifyLeadMs: 0,
  theme: 'system',
  sound: false,
  onboardingComplete: false,
  haptics: false,
}

export interface SettingsRecord extends Settings {
  id: string
}

export class PurrcatDatabase extends Dexie {
  accounts!: Table<Account, string>
  modelGroups!: Table<ModelGroup, string>
  planPresets!: Table<PlanPreset, [string, string]>
  settings!: Table<SettingsRecord, string>
  cooldowns!: Table<Cooldown, string>

  constructor(name = PURRCAT_DATABASE_NAME) {
    super(name)
    this.version(1).stores({
      accounts: '&id, archived, nickname',
      modelGroups: '&id, sortOrder',
      planPresets: '[plan+modelGroupId], plan, modelGroupId',
      settings: '&id',
    })
    this.version(2).stores({
      accounts: '&id, archived, nickname',
      modelGroups: '&id, sortOrder',
      planPresets: '[plan+modelGroupId], plan, modelGroupId',
      settings: '&id',
      cooldowns: '&id, accountId, modelGroupId, state, resetAt, hitAt',
    })
  }
}
