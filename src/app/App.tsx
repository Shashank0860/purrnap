import { useEffect, useState } from 'react'
import { HomeScreen } from './HomeScreen'
import { useAppStore } from '../store/appStore'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { AccountDetailScreen } from '../features/accounts/AccountDetailScreen'
import type { Account } from '../domain/types'
import { webNotificationScheduler } from '../services/notifications/WebNotificationScheduler'
import { PwaExperience } from '../features/pwa/PwaExperience'

type Page = 'cafe' | 'settings' | 'account'

export default function App() {
  const [page, setPage] = useState<Page>('cafe')
  const [accountId, setAccountId] = useState('')
  const initialize = useAppStore((state) => state.initialize)
  const initialized = useAppStore((state) => state.initialized)
  const isLoading = useAppStore((state) => state.isLoading)
  const error = useAppStore((state) => state.error)
  const settings = useAppStore((state) => state.settings)
  const accounts = useAppStore((state) => state.accounts)
  const cooldowns = useAppStore((state) => state.cooldowns)
  const groups = useAppStore((state) => state.modelGroups)

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    if (!settings) return
    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )
    const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)')
    const applyThemeColor = () => {
      if (!themeColor) return
      themeColor.content =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && (systemDark?.matches ?? false))
          ? '#1F1B2E'
          : '#FFF6E9'
    }
    if (settings.theme === 'system') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.dataset.theme = settings.theme
    }
    applyThemeColor()
    if (settings.theme === 'system') {
      systemDark?.addEventListener('change', applyThemeColor)
      return () => systemDark?.removeEventListener('change', applyThemeColor)
    }
  }, [settings])

  useEffect(() => {
    if (!settings || !initialized) return
    const reconcile = () => {
      const reminders = cooldowns.flatMap((cooldown) => {
        const account = accounts.find(
          (item) => item.id === cooldown.accountId && !item.archived,
        )
        const group = groups.find((item) => item.id === cooldown.modelGroupId)
        return account && group
          ? [{ cooldown, accountName: account.nickname, groupName: group.name }]
          : []
      })
      webNotificationScheduler.reconcileAll(reminders, settings)
    }
    reconcile()
    window.addEventListener('focus', reconcile)
    document.addEventListener('visibilitychange', reconcile)
    return () => {
      window.removeEventListener('focus', reconcile)
      document.removeEventListener('visibilitychange', reconcile)
    }
  }, [accounts, cooldowns, groups, initialized, settings])

  if (!initialized) {
    if (error && !isLoading) {
      return (
        <div className="min-h-screen">
          <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-5 text-center">
            <h1 className="font-heading text-4xl font-semibold">
              The café is having a little hiccup
            </h1>
            <p className="font-semibold" role="alert">
              {error}
            </p>
            <button
              className="min-h-12 rounded-2xl border-2 border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)]"
              onClick={() => void initialize()}
              type="button"
            >
              Try again
            </button>
          </main>
          <PwaExperience />
        </div>
      )
    }
    return (
      <div className="min-h-screen">
        <main
          aria-busy="true"
          className="flex min-h-screen items-center justify-center px-5 text-center"
          role="status"
        >
          <div>
            <h1 className="font-heading text-4xl font-semibold">
              Waking up the café…
            </h1>
            <p className="mt-2 font-semibold text-ink/65">
              Getting your local cats comfy.
            </p>
          </div>
        </main>
        <PwaExperience />
      </div>
    )
  }

  const openAccount = (account: Account) => {
    setAccountId(account.id)
    setPage('account')
  }
  return (
    <div className="min-h-screen">
      <nav
        aria-label="Main navigation"
        className="sticky top-0 z-30 border-b-2 border-ink/30 bg-cream/95 px-4 py-3 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <button
            className="font-heading text-2xl font-semibold"
            onClick={() => setPage('cafe')}
            type="button"
          >
            CatNap
          </button>
          <div className="flex gap-2" role="group" aria-label="Pages">
            <button
              aria-current={page === 'cafe' ? 'page' : undefined}
              className={`min-h-10 rounded-full border-2 border-ink px-4 font-bold shadow-[2px_2px_0_var(--ink)] ${page === 'cafe' ? 'bg-tabby' : 'bg-cream'}`}
              onClick={() => setPage('cafe')}
              type="button"
            >
              Cat Café
            </button>
            <button
              aria-current={page === 'settings' ? 'page' : undefined}
              className={`min-h-10 rounded-full border-2 border-ink px-4 font-bold shadow-[2px_2px_0_var(--ink)] ${page === 'settings' ? 'bg-tabby' : 'bg-cream'}`}
              onClick={() => setPage('settings')}
              type="button"
            >
              Settings
            </button>
          </div>
        </div>
      </nav>
      <PwaExperience />
      {page === 'cafe' ? (
        <HomeScreen onOpenAccount={openAccount} />
      ) : page === 'settings' ? (
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-9">
          <SettingsScreen />
        </main>
      ) : (
        <AccountDetailScreen
          accountId={accountId}
          onBack={() => setPage('cafe')}
        />
      )}
    </div>
  )
}
