import { useEffect, useMemo, useState } from 'react'
import { AccountCard } from '../components/AccountCard'
import { Countdown } from '../components/Countdown'
import { AccountDialog } from '../features/accounts/AccountDialog'
import { NapTimeDialog } from '../features/cooldowns/NapTimeDialog'
import { sortAccounts } from '../domain/sorting'
import { getAccountStatus } from '../domain/status'
import type { Account, Cooldown } from '../domain/types'
import type { Clock } from '../domain/clock'
import { SystemClock } from '../services/clock/SystemClock'
import { useAppStore } from '../store/appStore'
import { playActionFeedback } from '../services/feedback/actionFeedback'

const moods = [
  { mood: 'awake', label: 'Awake now', badge: 'bg-mint' },
  { mood: 'half-awake', label: 'Half-awake', badge: 'bg-tabby' },
  { mood: 'napping', label: 'Napping', badge: 'bg-lavender' },
] as const

const applicationClock = new SystemClock()
const wakeDisplayMs = 3000

export interface HomeScreenProps {
  clock?: Clock
  onOpenAccount?: (account: Account) => void
}

export function HomeScreen({
  clock = applicationClock,
  onOpenAccount,
}: HomeScreenProps) {
  const accounts = useAppStore((state) => state.accounts)
  const cooldowns = useAppStore((state) => state.cooldowns)
  const groups = useAppStore((state) => state.modelGroups)
  const presets = useAppStore((state) => state.planPresets)
  const error = useAppStore((state) => state.error)
  const addAccount = useAppStore((state) => state.addAccount)
  const updateAccount = useAppStore((state) => state.updateAccount)
  const archiveAccount = useAppStore((state) => state.archiveAccount)
  const unarchiveAccount = useAppStore((state) => state.unarchiveAccount)
  const deleteAccount = useAppStore((state) => state.deleteAccount)
  const clearError = useAppStore((state) => state.clearError)
  const addCooldowns = useAppStore((state) => state.addCooldowns)
  const updateCooldown = useAppStore((state) => state.updateCooldown)
  const clearCooldown = useAppStore((state) => state.clearCooldown)
  const deleteCooldown = useAppStore((state) => state.deleteCooldown)
  const settings = useAppStore((state) => state.settings)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | undefined>()
  const [napDialogOpen, setNapDialogOpen] = useState(false)
  const [editingCooldown, setEditingCooldown] = useState<Cooldown | undefined>()
  const [napAccountId, setNapAccountId] = useState<string | undefined>()
  const [napGroupIds, setNapGroupIds] = useState<string[] | undefined>()
  const [needGroupId, setNeedGroupId] = useState<string | undefined>()
  const [now, setNow] = useState(() => clock.now())
  const [justWokeIds, setJustWokeIds] = useState<string[]>([])
  const [confirmation, setConfirmation] = useState<string | null>(null)

  const activeAccounts = useMemo(
    () => accounts.filter((account) => !account.archived),
    [accounts],
  )
  const archivedAccounts = useMemo(
    () => accounts.filter((account) => account.archived),
    [accounts],
  )
  const visibleGroups = useMemo(
    () => groups.filter((group) => !group.hidden),
    [groups],
  )
  const rows = useMemo(
    () =>
      sortAccounts(activeAccounts, groups, cooldowns, now, {
        ...(needGroupId ? { needGroupId } : {}),
      }),
    [activeAccounts, groups, cooldowns, now, needGroupId],
  )

  useEffect(() => {
    const nextResetAt = cooldowns
      .filter((item) => item.state === 'active' && item.resetAt > now)
      .reduce<number | undefined>(
        (soonest, item) =>
          soonest === undefined || item.resetAt < soonest
            ? item.resetAt
            : soonest,
        undefined,
      )
    if (nextResetAt === undefined) return

    const timeout = window.setTimeout(
      () => {
        const freshNow = clock.now()
        const wakingIds = [
          ...new Set(
            cooldowns
              .filter(
                (item) =>
                  item.state === 'active' &&
                  item.resetAt > now &&
                  item.resetAt <= freshNow,
              )
              .map((item) => item.accountId),
          ),
        ]
        if (wakingIds.length > 0) {
          void playActionFeedback(
            settings?.sound ?? false,
            settings?.haptics ?? false,
          )
          const wake = cooldowns.find(
            (item) =>
              wakingIds.includes(item.accountId) &&
              item.state === 'active' &&
              item.resetAt > now &&
              item.resetAt <= freshNow,
          )
          const wakingAccount = accounts.find(
            (item) => item.id === wake?.accountId,
          )
          const wakingGroup = groups.find(
            (item) => item.id === wake?.modelGroupId,
          )
          if (wakingAccount && wakingGroup)
            setConfirmation(
              `${wakingAccount.nickname} woke up! ${wakingGroup.name} is ready on this account.`,
            )
          setJustWokeIds((previous) => [
            ...new Set([...previous, ...wakingIds]),
          ])
          window.setTimeout(
            () =>
              setJustWokeIds((previous) =>
                previous.filter((id) => !wakingIds.includes(id)),
              ),
            wakeDisplayMs,
          )
        }
        setNow(freshNow)
      },
      Math.min(2_147_000_000, Math.max(0, nextResetAt - clock.now())),
    )
    return () => window.clearTimeout(timeout)
  }, [accounts, cooldowns, groups, clock, now, settings?.haptics, settings?.sound])

  useEffect(() => {
    if (!confirmation) return
    const timeout = window.setTimeout(() => setConfirmation(null), 4000)
    return () => window.clearTimeout(timeout)
  }, [confirmation])

  function openCreateDialog() {
    setEditingAccount(undefined)
    setDialogOpen(true)
  }

  function openEditDialog(account: Account) {
    setEditingAccount(account)
    setDialogOpen(true)
  }

  function openNapDialog(accountId?: string, groupIds?: string[]) {
    setEditingCooldown(undefined)
    setNapAccountId(accountId)
    setNapGroupIds(groupIds)
    setNapDialogOpen(true)
  }

  function openEditCooldown(cooldown: Cooldown) {
    setEditingCooldown(cooldown)
    setNapAccountId(cooldown.accountId)
    setNapGroupIds([cooldown.modelGroupId])
    setNapDialogOpen(true)
  }

  function closeNapDialog() {
    setNapDialogOpen(false)
    setEditingCooldown(undefined)
    setNapAccountId(undefined)
    setNapGroupIds(undefined)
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

  function handleDeleteCooldown(cooldown: Cooldown) {
    const groupName =
      groups.find((group) => group.id === cooldown.modelGroupId)?.name ??
      'this cooldown'
    if (window.confirm(`Permanently delete ${groupName} cooldown?`)) {
      runAction(() => deleteCooldown(cooldown.id))
    }
  }

  function renderRow(row: (typeof rows)[number]) {
    return (
      <AccountCard
        account={row.account}
        cooldowns={cooldowns.filter(
          (item) => item.accountId === row.account.id,
        )}
        groups={groups}
        justWoke={justWokeIds.includes(row.account.id)}
        key={row.account.id}
        now={now}
        onArchive={(account) => runAction(() => archiveAccount(account.id))}
        onClearCooldown={(item) => runAction(() => clearCooldown(item.id))}
        onDelete={handleDelete}
        onDeleteCooldown={handleDeleteCooldown}
        onEditCooldown={openEditCooldown}
        onEdit={openEditDialog}
        onNap={(account) => openNapDialog(account.id)}
        onOpenAccount={onOpenAccount}
        status={row.status}
      />
    )
  }

  function renderCards(mood: (typeof moods)[number]['mood']) {
    return rows.filter((row) => row.status.mood === mood).map(renderRow)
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
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="min-h-12 rounded-2xl border-[2.5px] border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)]"
          onClick={() => openNapDialog()}
          type="button"
        >
          Nap time{' '}
          <span className="ml-1 text-sm font-semibold">Log a limit hit</span>
        </button>
        <section
          aria-label="I need filter"
          className="flex min-w-0 flex-wrap items-center gap-2"
        >
          <span className="font-heading text-xl font-semibold">I need</span>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Choose a model group"
          >
            <button
              aria-pressed={!needGroupId}
              className={`min-h-10 rounded-full border-2 border-ink px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)] ${!needGroupId ? 'bg-tabby' : 'bg-cream'}`}
              onClick={() => setNeedGroupId(undefined)}
              type="button"
            >
              Any model
            </button>
            {visibleGroups.map((group) => (
              <button
                aria-pressed={needGroupId === group.id}
                className={`min-h-10 rounded-full border-2 border-ink px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)] ${needGroupId === group.id ? 'bg-tabby' : 'bg-cream'}`}
                key={group.id}
                onClick={() => setNeedGroupId(group.id)}
                type="button"
              >
                {group.name}
              </button>
            ))}
          </div>
        </section>
      </div>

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
          {needGroupId &&
            (() => {
              const needed = visibleGroups.find(
                (group) => group.id === needGroupId,
              )
              const suggested = rows.find((row) => row.readyForNeed)
              if (!needed) return null
              return (
                <aside className="rounded-2xl border-2 border-ink bg-mint/70 p-4 shadow-[3px_3px_0_var(--ink)]">
                  {suggested ? (
                    <p className="font-bold">
                      Switch to {suggested.account.nickname}: {needed.name} is
                      ready, with {suggested.status.readyCount} model groups
                      awake.
                    </p>
                  ) : (
                    <p className="font-bold">
                      No account is ready for {needed.name} right now.
                    </p>
                  )}
                </aside>
              )
            })()}

          {rows.some((row) => row.status.nextWakeAt !== undefined) &&
            (() => {
              const next = rows
                .filter((row) => row.status.nextWakeAt !== undefined)
                .sort(
                  (left, right) =>
                    left.status.nextWakeAt! - right.status.nextWakeAt!,
                )[0]
              return next?.status.nextWakeAt ? (
                <aside className="rounded-2xl border-2 border-ink bg-lavender/75 p-4 shadow-[3px_3px_0_var(--ink)]">
                  <p className="font-bold">
                    Next wake-up: {next.account.nickname} in{' '}
                    <Countdown resetAt={next.status.nextWakeAt} clock={clock} />
                  </p>
                </aside>
              ) : null
            })()}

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

          {needGroupId ? (
            <section aria-labelledby="need-results-heading">
              <h2
                className="mb-3 font-heading text-2xl font-semibold"
                id="need-results-heading"
              >
                {visibleGroups.find((group) => group.id === needGroupId)?.name}{' '}
                accounts
              </h2>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {rows.map(renderRow)}
              </div>
            </section>
          ) : (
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
          )}
        </>
      )}

      <button
        className="safe-area-fab fixed z-20 min-h-14 rounded-full border-[2.5px] border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)]"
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
                cooldowns={cooldowns.filter(
                  (item) => item.accountId === account.id,
                )}
                groups={groups}
                key={account.id}
                now={now}
                onArchive={(item) => runAction(() => unarchiveAccount(item.id))}
                onDelete={handleDelete}
                onDeleteCooldown={handleDeleteCooldown}
                onEditCooldown={openEditCooldown}
                onEdit={openEditDialog}
                onOpenAccount={onOpenAccount}
                status={getAccountStatus(account, groups, cooldowns, now)}
              />
            ))}
          </div>
        </details>
      )}

      <footer className="pb-20 text-center text-sm font-semibold text-ink/55">
        CatNap · the café is open
      </footer>

      {confirmation && (
        <p
          aria-live="polite"
          className="safe-area-toast fixed left-4 right-4 z-30 mx-auto max-w-md rounded-2xl border-2 border-ink bg-mint p-4 text-center font-bold shadow-[3px_3px_0_var(--ink)]"
          role="status"
        >
          {confirmation}
        </p>
      )}

      <NapTimeDialog
        accounts={accounts}
        clock={clock}
        editCooldown={editingCooldown}
        groups={groups}
        initialAccountId={napAccountId}
        initialGroupIds={napGroupIds}
        onClose={closeNapDialog}
        onSave={async (items) => {
          if (editingCooldown) await updateCooldown(items[0])
          else await addCooldowns(items)
        }}
        onSaved={(count) =>
          setConfirmation(
            count === 1
              ? 'Nap logged. We’ll keep an eye on the reset.'
              : `Nap logged for ${count} model groups.`,
          )
        }
        open={napDialogOpen}
        presets={presets}
      />

      <AccountDialog
        account={editingAccount}
        onClose={() => setDialogOpen(false)}
        onSave={saveAccount}
        open={dialogOpen}
      />
    </main>
  )
}
