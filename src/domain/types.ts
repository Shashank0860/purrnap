export type Plan = 'free' | 'pro' | 'ultra'

export type Coat = 'tabby' | 'grey' | 'black' | 'white' | 'calico'

export type Precision = 'exact' | 'countdown' | 'estimate'

export type Result<T, E extends string> =
  { ok: true; value: T } | { ok: false; error: E }

export interface Account {
  id: string
  nickname: string
  emailLabel?: string
  plan: Plan
  coat: Coat
  archived: boolean
  createdAt: number
}

export interface ModelGroup {
  id: string
  name: string
  models: string[]
  sortOrder: number
  hidden: boolean
}

export interface PlanPreset {
  plan: Plan
  modelGroupId: string
  cooldownMs: number
}

export interface Cooldown {
  id: string
  accountId: string
  modelGroupId: string
  hitAt: number
  resetAt: number
  precision: Precision
  state: 'active' | 'cleared'
  note?: string
}

export interface Settings {
  notifyLeadMs: number
  quietHours?: { fromMin: number; toMin: number }
  theme: 'system' | 'light' | 'dark'
  sound: boolean
  onboardingComplete?: boolean
  haptics?: boolean
}
