import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Clock } from '../../domain/clock'
import type { Account, Coat, Plan } from '../../domain/types'
import { SystemClock } from '../../services/clock/SystemClock'
import { useAndroidBackHandler } from '../../services/platform/androidBackButton'
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility'

interface AccountDialogProps {
  account?: Account
  open: boolean
  onClose: () => void
  onSave: (account: Account) => Promise<void>
  clock?: Clock
  createId?: () => string
}

const coats: { value: Coat; label: string }[] = [
  { value: 'tabby', label: 'Orange tabby' },
  { value: 'grey', label: 'Grey' },
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
  { value: 'calico', label: 'Calico' },
]

const plans: { value: Plan; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
  { value: 'ultra', label: 'Ultra' },
]

function generateAccountId(): string {
  return crypto.randomUUID()
}

export function AccountDialog({
  account,
  open,
  onClose,
  onSave,
  clock = new SystemClock(),
  createId = generateAccountId,
}: AccountDialogProps) {
  const [nickname, setNickname] = useState(account?.nickname ?? '')
  const [emailLabel, setEmailLabel] = useState(account?.emailLabel ?? '')
  const [plan, setPlan] = useState<Plan>(account?.plan ?? 'free')
  const [coat, setCoat] = useState<Coat>(account?.coat ?? 'tabby')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const dialogRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    // Reset form fields for the selected account when the dialog opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNickname(account?.nickname ?? '')
    setEmailLabel(account?.emailLabel ?? '')
    setPlan(account?.plan ?? 'free')
    setCoat(account?.coat ?? 'tabby')
    setError(null)
  }, [account, open])

  useAndroidBackHandler(onClose, open)
  useDialogAccessibility(open, dialogRef, onClose)

  if (!open) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedNickname = nickname.trim()
    if (trimmedNickname.length === 0) {
      setError('Give your cat a nickname first.')
      return
    }

    const trimmedEmail = emailLabel.trim()
    const nextAccount: Account = {
      id: account?.id ?? createId(),
      nickname: trimmedNickname,
      ...(trimmedEmail ? { emailLabel: trimmedEmail } : {}),
      plan,
      coat,
      archived: account?.archived ?? false,
      createdAt: account?.createdAt ?? clock.now(),
    }

    setError(null)
    setIsSaving(true)
    try {
      await onSave(nextAccount)
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save this account.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-5">
      <section
        aria-labelledby="account-dialog-title"
        aria-modal="true"
        className="max-h-[calc(100dvh-0.5rem)] w-full max-w-lg overflow-y-auto rounded-t-3xl border-[2.5px] border-ink bg-cream p-5 shadow-[4px_4px_0_var(--ink)] sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-3xl sm:p-7"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink/65">
              {account ? 'A little profile update' : 'A new friend'}
            </p>
            <h2
              id="account-dialog-title"
              className="font-heading text-3xl font-semibold"
            >
              {account ? 'Edit account' : 'Adopt a cat'}
            </h2>
          </div>
          <button
            aria-label="Close dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink text-xl font-bold shadow-[2px_2px_0_var(--ink)]"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          <label
            className="block space-y-1.5 font-bold"
            htmlFor="account-nickname"
          >
            <span>
              Nickname{' '}
              <span aria-hidden="true" className="text-hiss">
                *
              </span>
            </span>
            <input
              autoComplete="off"
              className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
              data-autofocus
              id="account-nickname"
              maxLength={60}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="Biscuit"
              required
              value={nickname}
            />
          </label>

          <label
            className="block space-y-1.5 font-bold"
            htmlFor="account-email-label"
          >
            <span>
              Email label{' '}
              <span className="font-normal text-ink/60">
                (optional, label only)
              </span>
            </span>
            <input
              autoComplete="off"
              className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
              id="account-email-label"
              maxLength={120}
              onChange={(event) => setEmailLabel(event.target.value)}
              placeholder="you@example.com"
              type="text"
              value={emailLabel}
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label
              className="block space-y-1.5 font-bold"
              htmlFor="account-plan"
            >
              Plan
              <select
                className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
                id="account-plan"
                onChange={(event) => setPlan(event.target.value as Plan)}
                value={plan}
              >
                {plans.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label
              className="block space-y-1.5 font-bold"
              htmlFor="account-coat"
            >
              Coat
              <select
                className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
                id="account-coat"
                onChange={(event) => setCoat(event.target.value as Coat)}
                value={coat}
              >
                {coats.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <p
              className="rounded-xl border-2 border-hiss bg-hiss/15 p-3 font-bold text-ink"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              className="min-h-12 rounded-2xl border-2 border-ink bg-cream px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)]"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="min-h-12 rounded-2xl border-[2.5px] border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)] disabled:cursor-wait disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving
                ? 'Saving…'
                : account
                  ? 'Save changes'
                  : 'Adopt this cat'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
