import type { AccountStatus } from '../domain/status'
import type { Account, Cooldown, ModelGroup } from '../domain/types'
import { Cat } from './Cat'
import { ModelChip } from './ModelChip'
import { Countdown } from './Countdown'
import { CalendarActions } from './CalendarActions'

export interface AccountCardProps {
  account: Account
  groups: ModelGroup[]
  status: AccountStatus
  cooldowns?: Cooldown[]
  now?: number
  justWoke?: boolean
  archived?: boolean
  onEdit: (account: Account) => void
  onArchive: (account: Account) => void
  onDelete: (account: Account) => void
  onNap?: (account: Account) => void
  onEditCooldown?: (cooldown: Cooldown) => void
  onClearCooldown?: (cooldown: Cooldown) => void
  onDeleteCooldown?: (cooldown: Cooldown) => void
  onOpenAccount?: (account: Account) => void
}

const statusCopy: Record<AccountStatus['mood'], string> = {
  awake: 'Awake, go!',
  'half-awake': 'Half-awake',
  napping: 'Taking a nap',
}

export function AccountCard({
  account,
  groups,
  status,
  cooldowns = [],
  now = 0,
  justWoke = false,
  archived = false,
  onEdit,
  onArchive,
  onDelete,
  onNap,
  onEditCooldown,
  onClearCooldown,
  onDeleteCooldown,
  onOpenAccount,
}: AccountCardProps) {
  const planLabel = account.plan[0].toUpperCase() + account.plan.slice(1)

  return (
    <article className="relative flex min-w-0 flex-col rounded-3xl border-[2.5px] border-ink bg-cream p-4 shadow-[3px_3px_0_var(--ink)] sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <Cat
          state={justWoke ? 'just-woke' : status.mood}
          coat={account.coat}
          plan={account.plan}
        />
        <div className="min-w-0 flex-1 pt-1">
          <h3 className="break-words font-heading text-xl font-semibold leading-tight sm:text-2xl">
            {account.nickname}
          </h3>
          <p className="mt-1 text-sm font-bold">{statusCopy[status.mood]}</p>
          {onOpenAccount && (
            <button
              className="mt-2 rounded-lg border border-ink px-3 py-1 text-sm font-bold hover:bg-tabby focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tabby"
              onClick={() => onOpenAccount(account)}
              type="button"
            >
              Account details
            </button>
          )}
          {account.emailLabel && (
            <p className="mt-1 break-all text-sm text-ink/70">
              {account.emailLabel}
            </p>
          )}
          <span className="mt-3 inline-flex rounded-full border border-ink/70 bg-tabby px-3 py-1 text-xs font-extrabold">
            {planLabel}
          </span>
        </div>
        <details className="group relative shrink-0">
          <summary
            aria-label={`Actions for ${account.nickname}`}
            className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border-2 border-ink text-xl font-extrabold shadow-[2px_2px_0_var(--ink)] marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tabby"
          >
            ⋯
          </summary>
          <div className="absolute right-0 top-12 z-20 flex min-w-36 flex-col rounded-2xl border-2 border-ink bg-cream p-2 shadow-[3px_3px_0_var(--ink)]">
            <button
              className="rounded-xl px-3 py-2 text-left font-bold hover:bg-tabby"
              onClick={() => onEdit(account)}
              type="button"
            >
              Edit
            </button>
            <button
              className="rounded-xl px-3 py-2 text-left font-bold hover:bg-tabby"
              onClick={() => onArchive(account)}
              type="button"
            >
              {archived ? 'Unarchive' : 'Archive'}
            </button>
            <button
              className="rounded-xl px-3 py-2 text-left font-bold text-hiss hover:bg-hiss/15"
              onClick={() => onDelete(account)}
              type="button"
            >
              Delete
            </button>
          </div>
        </details>
      </div>

      <div
        aria-label="Model group status"
        className="mt-4 flex flex-wrap gap-2"
        role="list"
      >
        {groups
          .filter((group) => !group.hidden)
          .map((group) => {
            const groupState = status.groups[group.id] ?? {
              state: 'ready' as const,
            }
            return (
              <ModelChip key={group.id} name={group.name} state={groupState} />
            )
          })}
      </div>

      {onNap && !archived && (
        <button
          className="mt-3 min-h-10 self-start rounded-xl border-2 border-ink bg-tabby px-4 py-2 text-sm font-extrabold shadow-[2px_2px_0_var(--ink)]"
          onClick={() => onNap(account)}
          type="button"
        >
          Nap time
        </button>
      )}

      {cooldowns.length > 0 && (
        <details className="mt-4 rounded-2xl border border-ink/45 bg-cream/70 p-3">
          <summary className="cursor-pointer font-bold">
            Cooldown log ({cooldowns.length})
          </summary>
          <ul className="mt-3 space-y-2">
            {cooldowns
              .slice()
              .sort((left, right) => right.hitAt - left.hitAt)
              .map((cooldown) => {
                const groupName =
                  groups.find((group) => group.id === cooldown.modelGroupId)
                    ?.name ?? 'Unknown model group'
                const active =
                  cooldown.state === 'active' && cooldown.resetAt > now
                return (
                  <li
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/30 p-2 text-xs"
                    key={cooldown.id}
                  >
                    <span className="min-w-0 flex-1">
                      <strong>{groupName}</strong> ·{' '}
                      {cooldown.state === 'cleared' ? (
                        'Cleared'
                      ) : active ? (
                        <Countdown resetAt={cooldown.resetAt} />
                      ) : (
                        'Ready'
                      )}
                      <span className="ml-1 text-ink/60">
                        ({cooldown.precision})
                      </span>
                      {cooldown.note && (
                        <span className="block break-words text-ink/70">
                          {cooldown.note}
                        </span>
                      )}
                    </span>
                    <span className="flex flex-wrap justify-end gap-2">
                      {active && (
                        <CalendarActions
                          accountName={account.nickname}
                          cooldown={cooldown}
                          groupName={groupName}
                        />
                      )}
                      {onEditCooldown && (
                        <button
                          className="rounded-lg border border-ink px-2 py-1 font-bold"
                          onClick={() => onEditCooldown(cooldown)}
                          type="button"
                        >
                          Edit
                        </button>
                      )}
                      {active && onClearCooldown && (
                        <button
                          className="rounded-lg border border-ink px-2 py-1 font-bold"
                          onClick={() => onClearCooldown(cooldown)}
                          type="button"
                        >
                          Ready early
                        </button>
                      )}
                      {onDeleteCooldown && (
                        <button
                          className="rounded-lg border border-ink px-2 py-1 font-bold text-hiss"
                          onClick={() => onDeleteCooldown(cooldown)}
                          type="button"
                        >
                          Delete
                        </button>
                      )}
                    </span>
                  </li>
                )
              })}
          </ul>
        </details>
      )}
    </article>
  )
}
