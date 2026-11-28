import type { AccountStatus } from '../domain/status'
import type { Account, ModelGroup } from '../domain/types'
import { Cat } from './Cat'

export interface AccountCardProps {
  account: Account
  groups: ModelGroup[]
  status: AccountStatus
  archived?: boolean
  onEdit: (account: Account) => void
  onArchive: (account: Account) => void
  onDelete: (account: Account) => void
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
  archived = false,
  onEdit,
  onArchive,
  onDelete,
}: AccountCardProps) {
  const planLabel = account.plan[0].toUpperCase() + account.plan.slice(1)

  return (
    <article className="relative flex min-w-0 flex-col rounded-3xl border-[2.5px] border-ink bg-cream p-4 shadow-[3px_3px_0_var(--ink)] sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <Cat state={status.mood} coat={account.coat} plan={account.plan} />
        <div className="min-w-0 flex-1 pt-1">
          <h3 className="break-words font-heading text-xl font-semibold leading-tight sm:text-2xl">
            {account.nickname}
          </h3>
          <p className="mt-1 text-sm font-bold">{statusCopy[status.mood]}</p>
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
      >
        {groups
          .filter((group) => !group.hidden)
          .map((group) => {
            const groupState = status.groups[group.id]
            const ready = !groupState || groupState.state === 'ready'
            return (
              <span
                className={`rounded-full border border-ink px-3 py-1 text-xs font-bold ${ready ? 'bg-mint' : 'bg-lavender'}`}
                key={group.id}
              >
                {group.name} · {ready ? 'Ready' : 'Napping'}
              </span>
            )
          })}
      </div>
    </article>
  )
}
