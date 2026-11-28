import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { Account, ModelGroup, PlanPreset, Settings } from '../domain/types'
import {
  AccountNotFoundError,
  DuplicateAccountIdError,
  errorMessage,
  type StorageService,
} from '../services/storage/StorageService'
import { dexieStorage } from '../services/storage/DexieStorage'

export interface AppState {
  accounts: Account[]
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
  updateSettings(settings: Settings): Promise<void>
  clearError(): void
}

export function createAppStore(storage: StorageService): StoreApi<AppState> {
  return createStore<AppState>()((set, get) => ({
    accounts: [],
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
        const [accounts, modelGroups, planPresets, settings] =
          await Promise.all([
            storage.getAllAccounts(),
            storage.getModelGroups(),
            storage.getPlanPresets(),
            storage.getSettings(),
          ])
        set({
          accounts,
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
          error: null,
        }))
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

    clearError: () => set({ error: null }),
  }))
}

export const appStore = createAppStore(dexieStorage)

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector)
}
