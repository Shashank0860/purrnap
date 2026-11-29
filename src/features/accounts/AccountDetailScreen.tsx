import { useEffect, useState } from 'react'
import type { Cooldown } from '../../domain/types'
import { getAccountStatus } from '../../domain/status'
import { AccountCard } from '../../components/AccountCard'
import { AccountDialog } from './AccountDialog'
import { NapTimeDialog } from '../cooldowns/NapTimeDialog'
import { SystemClock } from '../../services/clock/SystemClock'
import { subscribeToAppResume } from '../../services/platform/capacitorRuntime'
import { useAppStore } from '../../store/appStore'

const accountClock = new SystemClock()

export function AccountDetailScreen({
  accountId,
  onBack,
}: {
  accountId: string
  onBack: () => void
}) {
  const accounts = useAppStore((s) => s.accounts)
  const cooldowns = useAppStore((s) => s.cooldowns)
  const groups = useAppStore((s) => s.modelGroups)
  const presets = useAppStore((s) => s.planPresets)
  const updateAccount = useAppStore((s) => s.updateAccount)
  const archive = useAppStore((s) => s.archiveAccount)
  const recover = useAppStore((s) => s.unarchiveAccount)
  const remove = useAppStore((s) => s.deleteAccount)
  const addCooldowns = useAppStore((s) => s.addCooldowns)
  const updateCooldown = useAppStore((s) => s.updateCooldown)
  const clearCooldown = useAppStore((s) => s.clearCooldown)
  const deleteCooldown = useAppStore((s) => s.deleteCooldown)
  const [editOpen, setEditOpen] = useState(false)
  const [napOpen, setNapOpen] = useState(false)
  const [editCooldown, setEditCooldown] = useState<Cooldown>()
  const [notice, setNotice] = useState('')
  const account = accounts.find((item) => item.id === accountId)
  const related = cooldowns.filter((item) => item.accountId === accountId)
  const [now, setNow] = useState(() => accountClock.now())
  const nextResetAt = related.reduce<number | undefined>(
    (soonest, item) =>
      item.state === 'active' &&
      item.resetAt > now &&
      (soonest === undefined || item.resetAt < soonest)
        ? item.resetAt
        : soonest,
    undefined,
  )

  useEffect(() => {
    if (nextResetAt === undefined) return
    const timeout = window.setTimeout(
      () => setNow(accountClock.now()),
      Math.min(2_147_000_000, Math.max(0, nextResetAt - accountClock.now())),
    )
    return () => window.clearTimeout(timeout)
  }, [nextResetAt])

  useEffect(
    () => subscribeToAppResume(() => setNow(accountClock.now())),
    [],
  )

  if (!account)
    return (
      <div className="mx-auto max-w-4xl p-5">
        <button className="font-bold underline" onClick={onBack} type="button">
          ← Back to café
        </button>
        <p className="mt-5" role="alert">
          That account is no longer available.
        </p>
      </div>
    )
  const run = (action: Promise<void>) =>
    void action
      .then(() => setNotice('Saved.'))
      .catch((e: unknown) =>
        setNotice(e instanceof Error ? e.message : 'Could not save.'),
      )
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-8 sm:py-9">
      <button
        className="self-start rounded-xl border-2 border-ink bg-cream px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)]"
        onClick={onBack}
        type="button"
      >
        ← Back to café
      </button>
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[.17em] text-ink/60">
          Account details
        </p>
        <h1 className="font-heading text-4xl font-semibold">
          {account.nickname}
        </h1>
      </header>
      {notice && (
        <p
          className="rounded-xl border-2 border-ink bg-mint p-3 font-bold"
          role="status"
        >
          {notice}
        </p>
      )}
      <section className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div>
          <AccountCard
            account={account}
            cooldowns={related}
            groups={groups}
            now={now}
            onArchive={(item) =>
              run(item.archived ? recover(item.id) : archive(item.id))
            }
            onClearCooldown={(item) => run(clearCooldown(item.id))}
            onDelete={(item) => {
              if (
                window.confirm(
                  `Permanently delete ${item.nickname}? This cannot be undone.`,
                )
              )
                run(remove(item.id))
            }}
            onDeleteCooldown={(item) => {
              if (window.confirm('Permanently delete this cooldown entry?'))
                run(deleteCooldown(item.id))
            }}
            onEdit={() => setEditOpen(true)}
            onEditCooldown={(item) => {
              setEditCooldown(item)
              setNapOpen(true)
            }}
            onNap={() => {
              setEditCooldown(undefined)
              setNapOpen(true)
            }}
            status={getAccountStatus(account, groups, cooldowns, now)}
            archived={account.archived}
          />
        </div>
        <section className="rounded-3xl border-[2.5px] border-ink bg-lavender/35 p-5 shadow-[3px_3px_0_var(--ink)]">
          <h2 className="font-heading text-2xl">Model status</h2>
          <ul className="mt-3 space-y-3">
            {groups
              .filter((g) => !g.hidden)
              .map((group) => {
                const active = related
                  .filter(
                    (c) => c.modelGroupId === group.id && c.state === 'active',
                  )
                  .sort((a, b) => b.hitAt - a.hitAt || b.resetAt - a.resetAt)[0]
                const napping = active && active.resetAt > now
                return (
                  <li
                    className="rounded-2xl border-2 border-ink bg-cream p-3"
                    key={group.id}
                  >
                    <h3 className="font-heading text-xl">{group.name}</h3>
                    <p className="font-bold">
                      {napping
                        ? `Reset ${new Date(active.resetAt).toLocaleString()}`
                        : 'Ready now'}
                    </p>
                    <p className="text-sm text-ink/65">
                      {group.models.join(' · ')}
                    </p>
                  </li>
                )
              })}
          </ul>
        </section>
      </section>
      <section className="rounded-3xl border-2 border-ink bg-cream p-5">
        <h2 className="font-heading text-2xl">Cooldown history</h2>
        <p className="mt-1 font-semibold text-ink/70">
          Each log can be edited or cleared from the account card.
        </p>
        <ol className="mt-3 space-y-2">
          {related.length ? (
            related
              .slice()
              .sort((a, b) => b.hitAt - a.hitAt)
              .map((item) => (
                <li
                  className="flex flex-wrap justify-between gap-2 rounded-xl border border-ink/30 p-3"
                  key={item.id}
                >
                  <span>
                    <strong>
                      {groups.find((g) => g.id === item.modelGroupId)?.name ??
                        'Unknown group'}
                    </strong>
                    <br />
                    Hit {new Date(item.hitAt).toLocaleString()} · reset{' '}
                    {new Date(item.resetAt).toLocaleString()} · {item.precision}{' '}
                    · {item.state}
                  </span>
                  <button
                    className="rounded-lg border border-ink px-3 py-2 font-bold"
                    onClick={() => {
                      setEditCooldown(item)
                      setNapOpen(true)
                    }}
                    type="button"
                  >
                    Edit
                  </button>
                </li>
              ))
          ) : (
            <li>No cooldowns logged yet.</li>
          )}
        </ol>
      </section>
      <AccountDialog
        account={account}
        onClose={() => setEditOpen(false)}
        onSave={updateAccount}
        open={editOpen}
      />
      <NapTimeDialog
        accounts={accounts}
        editCooldown={editCooldown}
        groups={groups}
        initialAccountId={account.id}
        initialGroupIds={editCooldown ? [editCooldown.modelGroupId] : undefined}
        onClose={() => {
          setNapOpen(false)
          setEditCooldown(undefined)
        }}
        onSave={async (items) => {
          if (editCooldown) await updateCooldown(items[0])
          else await addCooldowns(items)
        }}
        onSaved={() => setNotice('Cooldown saved.')}
        open={napOpen}
        presets={presets}
      />
    </main>
  )
}
