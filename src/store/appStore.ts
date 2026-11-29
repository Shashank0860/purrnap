import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
  Settings,
} from '../domain/types'
import {
  AccountNotFoundError,
  DuplicateAccountIdError,
  errorMessage,
  type StorageService,
} from '../services/storage/StorageService'
import { dexieStorage } from '../services/storage/DexieStorage'
import { playActionFeedback } from '../services/feedback/actionFeedback'

export interface AppState {
  accounts: Account[]
  cooldowns: Cooldown[]
  modelGroups: ModelGroup[]
  planPresets: PlanPreset[]
  settings: Settings | null
  isLoading: boolean
  initialized: boolean
  error: string | null
  initialize(): Promise<void>
  refreshAccounts(): Promise<void>
  addAccount(account: Account): Promise<void>
  updateAccount(account: Account): Promise<void>
  archiveAccount(id: string): Promise<void>
  unarchiveAccount(id: string): Promise<void>
  deleteAccount(id: string): Promise<void>
  addCooldowns(cooldowns: Cooldown[]): Promise<void>
  updateCooldown(cooldown: Cooldown): Promise<void>
  clearCooldown(id: string): Promise<void>
  deleteCooldown(id: string): Promise<void>
  updateSettings(settings: Settings): Promise<void>
  updateModelGroups(groups: ModelGroup[]): Promise<void>
  updatePlanPresets(presets: PlanPreset[]): Promise<void>
  replaceAllData(data: {
    accounts: Account[]
    cooldowns: Cooldown[]
    groups: ModelGroup[]
    presets: PlanPreset[]
    settings: Settings
  }): Promise<void>
  resetData(): Promise<void>
  clearError(): void
}

export function createAppStore(storage: StorageService): StoreApi<AppState> {
  return createStore<AppState>()((set, get) => {
    const successFeedback = () => {
      const settings = get().settings
      void playActionFeedback(
        settings?.sound ?? false,
        settings?.haptics ?? false,
      )
    }

    return ({
    accounts: [],
    cooldowns: [],
    modelGroups: [],
    planPresets: [],
    settings: null,
    isLoading: false,
    initialized: false,
    error: null,

    initialize: async () => {
      if (get().initialized || get().isLoading) return
      set({ isLoading: true, error: null })
      try {
        await storage.initialize()
        const [accounts, cooldowns, modelGroups, planPresets, settings] =
          await Promise.all([
            storage.getAllAccounts(),
            storage.getAllCooldowns(),
            storage.getModelGroups(),
            storage.getPlanPresets(),
            storage.getSettings(),
          ])
        set({
          accounts,
          cooldowns,
          modelGroups,
          planPresets,
          settings,
          isLoading: false,
          initialized: true,
          error: null,
        })
      } catch (error) {
        set({ isLoading: false, error: errorMessage(error) })
      }
    },

    refreshAccounts: async () => {
      set({ isLoading: true, error: null })
      try {
        const accounts = await storage.getAllAccounts()
        set({ accounts, isLoading: false, error: null })
      } catch (error) {
        set({ isLoading: false, error: errorMessage(error) })
        throw error
      }
    },

    addAccount: async (account) => {
      if (get().accounts.some((existing) => existing.id === account.id)) {
        const error = new DuplicateAccountIdError(account.id)
        set({ error: error.message })
        throw error
      }
      try {
        await storage.createAccount(account)
        set((state) => ({
          accounts: [...state.accounts, account],
          error: null,
        }))
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    updateAccount: async (account) => {
      if (!get().accounts.some((existing) => existing.id === account.id)) {
        const error = new AccountNotFoundError(account.id)
        set({ error: error.message })
        throw error
      }
      try {
        await storage.updateAccount(account)
        set((state) => ({
          accounts: state.accounts.map((existing) =>
            existing.id === account.id ? account : existing,
          ),
          error: null,
        }))
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    archiveAccount: async (id) => {
      const account = get().accounts.find((candidate) => candidate.id === id)
      if (!account) {
        const error = new AccountNotFoundError(id)
        set({ error: error.message })
        throw error
      }
      await get().updateAccount({ ...account, archived: true })
    },

    unarchiveAccount: async (id) => {
      const account = get().accounts.find((candidate) => candidate.id === id)
      if (!account) {
        const error = new AccountNotFoundError(id)
        set({ error: error.message })
        throw error
      }
      await get().updateAccount({ ...account, archived: false })
    },

    deleteAccount: async (id) => {
      if (!get().accounts.some((account) => account.id === id)) {
        const error = new AccountNotFoundError(id)
        set({ error: error.message })
        throw error
      }
      try {
        await storage.deleteAccount(id)
        set((state) => ({
          accounts: state.accounts.filter((account) => account.id !== id),
          cooldowns: state.cooldowns.filter(
            (cooldown) => cooldown.accountId !== id,
          ),
          error: null,
        }))
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    addCooldowns: async (cooldowns) => {
      try {
        await storage.createCooldowns(cooldowns)
        set((state) => ({
          cooldowns: [...state.cooldowns, ...cooldowns],
          error: null,
        }))
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    updateCooldown: async (cooldown) => {
      if (!get().cooldowns.some((item) => item.id === cooldown.id)) {
        const error = new Error(`Cooldown "${cooldown.id}" was not found.`)
        set({ error: error.message })
        throw error
      }
      try {
        await storage.updateCooldown(cooldown)
        set((state) => ({
          cooldowns: state.cooldowns.map((item) =>
            item.id === cooldown.id ? cooldown : item,
          ),
          error: null,
        }))
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    clearCooldown: async (id) => {
      const cooldown = get().cooldowns.find((item) => item.id === id)
      if (!cooldown) {
        const error = new Error(`Cooldown "${id}" was not found.`)
        set({ error: error.message })
        throw error
      }
      await get().updateCooldown({ ...cooldown, state: 'cleared' })
    },

    deleteCooldown: async (id) => {
      try {
        await storage.deleteCooldown(id)
        set((state) => ({
          cooldowns: state.cooldowns.filter((item) => item.id !== id),
          error: null,
        }))
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    updateSettings: async (settings) => {
      try {
        await storage.updateSettings(settings)
        set({ settings, error: null })
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    updateModelGroups: async (modelGroups) => {
      try {
        if (!storage.saveModelGroups)
          throw new Error(
            'Model group editing is unavailable in this storage adapter.',
          )
        await storage.saveModelGroups(modelGroups)
        set({ modelGroups, error: null })
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    updatePlanPresets: async (planPresets) => {
      try {
        if (!storage.savePlanPresets)
          throw new Error(
            'Preset editing is unavailable in this storage adapter.',
          )
        await storage.savePlanPresets(planPresets)
        set({ planPresets, error: null })
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    replaceAllData: async (data) => {
      try {
        if (!storage.replaceAllData)
          throw new Error(
            'Backup import is unavailable in this storage adapter.',
          )
        await storage.replaceAllData(data)
        set({
          accounts: data.accounts,
          cooldowns: data.cooldowns,
          modelGroups: data.groups,
          planPresets: data.presets,
          settings: data.settings,
          error: null,
        })
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    resetData: async () => {
      try {
        if (!storage.resetData)
          throw new Error('Data reset is unavailable in this storage adapter.')
        await storage.resetData()
        const [modelGroups, planPresets, settings] = await Promise.all([
          storage.getModelGroups(),
          storage.getPlanPresets(),
          storage.getSettings(),
        ])
        set({
          accounts: [],
          cooldowns: [],
          modelGroups,
          planPresets,
          settings,
          error: null,
        })
        successFeedback()
      } catch (error) {
        set({ error: errorMessage(error) })
        throw error
      }
    },

    clearError: () => set({ error: null }),
    })
  })
}

export const appStore = createAppStore(dexieStorage)

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector)
}
