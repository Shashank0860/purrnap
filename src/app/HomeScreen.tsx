import { useMemo, useState } from 'react'
import { AccountCard } from '../components/AccountCard'
import { AccountDialog } from '../features/accounts/AccountDialog'
import { sortAccounts } from '../domain/sorting'
import { getAccountStatus } from '../domain/status'
import type { Account } from '../domain/types'
import { SystemClock } from '../services/clock/SystemClock'
import { useAppStore } from '../store/appStore'

const moods = [
  { mood: 'awake', label: 'Awake now', badge: 'bg-mint' },
  { mood: 'half-awake', label: 'Half-awake', badge: 'bg-tabby' },
  { mood: 'napping', label: 'Napping', badge: 'bg-lavender' },
] as const

const applicationClock = new SystemClock()

export function HomeScreen() {
  const accounts = useAppStore((state) => state.accounts)
  const groups = useAppStore((state) => state.modelGroups)
  const settings = useAppStore((state) => state.settings)
  const error = useAppStore((state) => state.error)
  const addAccount = useAppStore((state) => state.addAccount)
  const updateAccount = useAppStore((state) => state.updateAccount)
  const archiveAccount = useAppStore((state) => state.archiveAccount)
  const unarchiveAccount = useAppStore((state) => state.unarchiveAccount)
  const deleteAccount = useAppStore((state) => state.deleteAccount)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const clearError = useAppStore((state) => state.clearError)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | undefined>()

  const activeAccounts = useMemo(
    () => accounts.filter((account) => !account.archived),
    [accounts],
  )
  const archivedAccounts = useMemo(
    () => accounts.filter((account) => account.archived),
    [accounts],
  )
  const rows = useMemo(
    () => sortAccounts(activeAccounts, groups, [], applicationClock.now()),
    [activeAccounts, groups],
  )

  function openCreateDialog() {
    setEditingAccount(undefined)
    setDialogOpen(true)
  }

  function openEditDialog(account: Account) {
    setEditingAccount(account)
    setDialogOpen(true)
  }

  async function saveAccount(account: Account) {
    if (accounts.some((existing) => existing.id === account.id)) {
      await updateAccount(account)
    } else {
      await addAccount(account)
    }
    setDialogOpen(false)
    setEditingAccount(undefined)
  }

  function runAction(action: () => Promise<void>) {
    void action().catch(() => undefined)
  }

  function handleDelete(account: Account) {
    const confirmed = window.confirm(
      `Permanently delete ${account.nickname}? This cannot be undone.`,
    )
    if (confirmed) runAction(() => deleteAccount(account.id))
  }

  async function changeTheme(theme: 'system' | 'light' | 'dark') {
    if (!settings) return
    await updateSettings({ ...settings, theme })
  }

  function renderCards(mood: (typeof moods)[number]['mood']) {
    return rows
      .filter((row) => row.status.mood === mood)
      .map((row) => (
        <AccountCard
          account={row.account}
          groups={groups}
          key={row.account.id}
          onArchive={(account) => runAction(() => archiveAccount(account.id))}
          onDelete={handleDelete}
          onEdit={openEditDialog}
          status={row.status}
        />
      ))
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-7 px-4 py-6 sm:gap-9 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-extrabold uppercase tracking-[0.17em] text-ink/60">
            A cozy little quota corner
          </p>
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            Cat Café
          </h1>
          <p className="mt-1 font-semibold text-ink/70">
            {activeAccounts.length}{' '}
            {activeAccounts.length === 1 ? 'account' : 'accounts'} at the café
          </p>
        </div>
        <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-cream px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)]">
          <span>Theme</span>
          <select
            aria-label="Theme"
            className="max-w-24 cursor-pointer bg-transparent outline-none"
            onChange={(event) =>
              runAction(() =>
                changeTheme(event.target.value as 'system' | 'light' | 'dark'),
              )
            }
            value={settings?.theme ?? 'system'}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </header>

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-hiss bg-hiss/15 p-4"
          role="alert"
        >
          <p className="font-bold">{error}</p>
          <button
            className="rounded-xl border border-ink px-3 py-2 font-bold"
            onClick={clearError}
            type="button"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeAccounts.length === 0 ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border-[2.5px] border-ink bg-tabby/40 px-5 py-12 text-center shadow-[3px_3px_0_var(--ink)]">
          <p className="font-heading text-2xl font-semibold sm:text-3xl">
            No cats yet. Adopt your first account.
          </p>
          <p className="max-w-md font-semibold text-ink/75">
            Give each account a name and a coat so you can spot it at a glance.
          </p>
          <button
            className="min-h-12 rounded-2xl border-[2.5px] border-ink bg-tabby px-6 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)]"
            onClick={openCreateDialog}
            type="button"
          >
            Adopt a cat
          </button>
        </section>
      ) : (
        <>
          <section
            aria-label="Account status summary"
            className="grid grid-cols-3 gap-2 sm:gap-4"
          >
            {moods.map((item) => (
              <div
                className={`rounded-2xl border-2 border-ink ${item.badge} p-3 shadow-[2px_2px_0_var(--ink)] sm:p-4`}
                key={item.mood}
              >
                <p className="text-[11px] font-extrabold leading-tight sm:text-sm">
                  {item.label}
                </p>
                <p className="font-heading text-2xl font-semibold sm:text-3xl">
                  {rows.filter((row) => row.status.mood === item.mood).length}
                </p>
              </div>
            ))}
          </section>

          <div className="space-y-7">
            {moods.map((item) => {
              const cards = renderCards(item.mood)
              if (cards.length === 0) return null
              return (
                <section
                  aria-labelledby={`section-${item.mood}`}
                  key={item.mood}
                >
                  <h2
                    className="mb-3 font-heading text-2xl font-semibold"
                    id={`section-${item.mood}`}
                  >
                    {item.label}
                  </h2>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {cards}
                  </div>
                </section>
              )
            })}
          </div>
        </>
      )}

      <button
        className="fixed bottom-5 right-5 z-20 min-h-14 rounded-full border-[2.5px] border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)] sm:bottom-8 sm:right-8"
        onClick={openCreateDialog}
        type="button"
      >
        + Adopt a cat
      </button>

      {archivedAccounts.length > 0 && (
        <details className="rounded-2xl border-2 border-ink/60 bg-cream p-4">
          <summary className="cursor-pointer font-heading text-xl font-semibold">
            Archived cats ({archivedAccounts.length})
          </summary>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {archivedAccounts.map((account) => (
              <AccountCard
                account={account}
                archived
                groups={groups}
                key={account.id}
                onArchive={(item) => runAction(() => unarchiveAccount(item.id))}
                onDelete={handleDelete}
                onEdit={openEditDialog}
                status={getAccountStatus(
                  account,
                  groups,
                  [],
                  applicationClock.now(),
                )}
              />
            ))}
          </div>
        </details>
      )}

      <footer className="pb-20 text-center text-sm font-semibold text-ink/55">
        Purrcat · Phase 2 · the café is open
      </footer>

      <AccountDialog
        account={editingAccount}
        onClose={() => setDialogOpen(false)}
        onSave={saveAccount}
        open={dialogOpen}
      />
    </main>
  )
}
