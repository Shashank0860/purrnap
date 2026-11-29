import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { buildCooldown, type CooldownInput } from '../../domain/resetCalc'
import { parseDuration } from '../../domain/duration'
import { parseExactTime } from '../../domain/exactTime'
import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
} from '../../domain/types'
import type { Clock } from '../../domain/clock'
import { SystemClock } from '../../services/clock/SystemClock'
import { Countdown } from '../../components/Countdown'
import { useAndroidBackHandler } from '../../services/platform/androidBackButton'
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility'

type Mode = 'countdown' | 'exact' | 'estimate'
type EarlierHit = 'now' | '10m' | '30m' | '1h'

export interface NapTimeDialogProps {
  open: boolean
  accounts: Account[]
  groups: ModelGroup[]
  presets: PlanPreset[]
  onClose: () => void
  onSave: (cooldowns: Cooldown[]) => Promise<void>
  onSaved?: (count: number) => void
  editCooldown?: Cooldown
  initialAccountId?: string
  initialGroupIds?: string[]
  clock?: Clock
  createId?: () => string
}

const systemClock = new SystemClock()
const earlierHitMs: Record<EarlierHit, number> = {
  now: 0,
  '10m': 10 * 60_000,
  '30m': 30 * 60_000,
  '1h': 60 * 60_000,
}

function exactInputFromTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  const hour = date.getHours() % 12 || 12
  const meridiem = date.getHours() >= 12 ? 'PM' : 'AM'
  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}, ${hour}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')} ${meridiem}`
}

function longDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function errorCopy(error: string): string {
  if (error === 'empty') return 'Add a time first.'
  if (error === 'no_unit') return 'Add a unit, like 5h or 30m.'
  if (error === 'zero') return 'The cooldown needs to last longer than zero.'
  if (error === 'in_past') return 'That reset time has already passed.'
  if (error === 'no_preset')
    return 'There is no estimate for this plan and model group yet.'
  return 'Hiss! I can’t read that time. Check the date or duration and try again.'
}

export function NapTimeDialog({
  open,
  accounts,
  groups,
  presets,
  onClose,
  onSave,
  onSaved,
  editCooldown,
  initialAccountId,
  initialGroupIds,
  clock = systemClock,
  createId = () => crypto.randomUUID(),
}: NapTimeDialogProps) {
  const visibleGroups = groups.filter((group) => !group.hidden)
  const activeAccounts = accounts.filter(
    (account) => !account.archived || account.id === editCooldown?.accountId,
  )
  const selectionGroups = groups.filter(
    (group) => !group.hidden || group.id === editCooldown?.modelGroupId,
  )
  const [accountId, setAccountId] = useState('')
  const [groupIds, setGroupIds] = useState<string[]>([])
  const [mode, setMode] = useState<Mode>('estimate')
  const [duration, setDuration] = useState('5h')
  const [exactTime, setExactTime] = useState('')
  const [earlierHit, setEarlierHit] = useState<EarlierHit>('now')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const dialogRef = useRef<HTMLElement>(null)
  const [now, setNow] = useState(() => clock.now())

  useEffect(() => {
    if (!open) return
    // Reset the sheet inputs to the current cooldown/account on open.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(clock.now())
    setError(null)
    if (editCooldown) {
      setAccountId(editCooldown.accountId)
      setGroupIds([editCooldown.modelGroupId])
      setMode('exact')
      setExactTime(exactInputFromTimestamp(editCooldown.resetAt))
      setNote(editCooldown.note ?? '')
    } else {
      setAccountId(
        initialAccountId ?? accounts.find((item) => !item.archived)?.id ?? '',
      )
      setGroupIds(
        initialGroupIds?.length
          ? initialGroupIds
          : groups.find((group) => !group.hidden)
            ? [groups.find((group) => !group.hidden)!.id]
            : [],
      )
      setMode('estimate')
      setDuration('5h')
      setExactTime('')
      setEarlierHit('now')
      setNote('')
    }
  }, [
    open,
    editCooldown,
    clock,
    accounts,
    groups,
    initialAccountId,
    initialGroupIds,
  ])

  useEffect(() => {
    if (!open) return
    const interval = window.setInterval(() => setNow(clock.now()), 1000)
    return () => window.clearInterval(interval)
  }, [open, clock])

  const allSelected =
    visibleGroups.length > 0 &&
    visibleGroups.every((group) => groupIds.includes(group.id))
  const account = activeAccounts.find((item) => item.id === accountId)

  const inputResult = useMemo((): { input?: CooldownInput; error?: string } => {
    if (mode === 'countdown') {
      const result = parseDuration(duration)
      return result.ok
        ? { input: { mode: 'countdown', durationMs: result.value } }
        : { error: result.error }
    }
    if (mode === 'exact') {
      const result = parseExactTime(exactTime, now)
      return result.ok
        ? { input: { mode: 'exact', resetAt: result.value.ms } }
        : { error: result.error }
    }
    return {
      input: {
        mode: 'estimate',
        hitAt: now - earlierHitMs[earlierHit],
      },
    }
  }, [mode, duration, exactTime, now, earlierHit])

  const preview = (() => {
    if (!account || groupIds.length === 0 || !inputResult.input) return []
    const previewNow = now
    return groupIds.flatMap((modelGroupId) => {
      const result = buildCooldown({
        id: 'preview',
        accountId: account.id,
        modelGroupId,
        input: inputResult.input!,
        now: previewNow,
        plan: account.plan,
        presets,
      })
      return result.ok ? [{ modelGroupId, resetAt: result.value.resetAt }] : []
    })
  })()

  function toggleGroup(id: string) {
    setGroupIds((selected) =>
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    )
    setError(null)
  }

  function toggleAll() {
    setGroupIds(allSelected ? [] : visibleGroups.map((group) => group.id))
    setError(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!account) {
      setError('Choose an account first.')
      return
    }
    if (groupIds.length === 0) {
      setError('Choose at least one model group.')
      return
    }
    if (inputResult.error) {
      setError(errorCopy(inputResult.error))
      return
    }
    if (!inputResult.input) return

    const timestamp = clock.now()
    const ids = editCooldown
      ? [editCooldown.id]
      : groupIds.map(() => createId())
    const cooldowns: Cooldown[] = []
    for (let index = 0; index < groupIds.length; index += 1) {
      const result = buildCooldown({
        id: ids[index],
        accountId: account.id,
        modelGroupId: groupIds[index],
        input: inputResult.input,
        now: timestamp,
        plan: account.plan,
        presets,
        ...(note.trim() ? { note: note.trim() } : {}),
      })
      if (!result.ok) {
        setError(errorCopy(result.error))
        return
      }
      cooldowns.push(result.value)
    }

    if (editCooldown) {
      cooldowns[0] = { ...cooldowns[0], state: editCooldown.state }
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(cooldowns)
      onSaved?.(cooldowns.length)
      onClose()
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? `Couldn’t save the nap: ${saveError.message}`
          : 'Couldn’t save the nap. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  useAndroidBackHandler(onClose, open)
  useDialogAccessibility(open, dialogRef, onClose)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-5">
      <section
        aria-labelledby="nap-time-title"
        aria-modal="true"
        className="max-h-[calc(100dvh-0.5rem)] w-full max-w-xl overflow-y-auto rounded-t-3xl border-[2.5px] border-ink bg-cream p-5 shadow-[4px_4px_0_var(--ink)] sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-3xl sm:p-7"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink/65">
              {editCooldown ? 'Tweak this nap' : 'A little rest for the model'}
            </p>
            <h2
              className="font-heading text-3xl font-semibold"
              id="nap-time-title"
            >
              Nap time
            </h2>
            <p className="mt-1 font-semibold text-ink/65">Log a limit hit</p>
          </div>
          <button
            aria-label="Close nap time dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink text-xl font-bold shadow-[2px_2px_0_var(--ink)]"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </header>

        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          <label className="block space-y-1.5 font-bold" htmlFor="nap-account">
            Account
            <select
              className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
              disabled={Boolean(editCooldown)}
              id="nap-account"
              onChange={(event) => {
                setAccountId(event.target.value)
                setError(null)
              }}
              value={accountId}
            >
              <option value="">Choose an account</option>
              {activeAccounts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nickname}{item.archived ? ' (archived)' : ''}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="space-y-2">
            <legend className="mb-2 font-bold">Model groups</legend>
            {!editCooldown && visibleGroups.length > 1 && (
              <button
                aria-pressed={allSelected}
                className={`rounded-full border-2 border-ink px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)] ${allSelected ? 'bg-tabby' : 'bg-cream'}`}
                onClick={toggleAll}
                type="button"
              >
                All models
              </button>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {selectionGroups.map((group) => (
                <label
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-ink/50 px-3 py-2 font-semibold"
                  key={group.id}
                >
                  <input
                    checked={groupIds.includes(group.id)}
                    disabled={Boolean(editCooldown)}
                    onChange={() => toggleGroup(group.id)}
                    type="checkbox"
                  />
                  {group.name}{group.hidden ? ' (retired)' : ''}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-bold">When will it wake?</legend>
            <div
              aria-label="Cooldown precision"
              className="grid grid-cols-3 gap-2"
              role="group"
            >
              {(
                [
                  ['countdown', 'Countdown'],
                  ['exact', 'Exact time'],
                  ['estimate', 'Not sure'],
                ] as const
              ).map(([value, label]) => (
                <button
                  aria-pressed={mode === value}
                  className={`min-h-11 rounded-xl border-2 border-ink px-2 py-2 text-sm font-extrabold shadow-[2px_2px_0_var(--ink)] ${mode === value ? 'bg-tabby' : 'bg-cream'}`}
                  key={value}
                  onClick={() => {
                    setMode(value)
                    setError(null)
                  }}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {mode === 'countdown' && (
            <label
              className="block space-y-1.5 font-bold"
              htmlFor="nap-duration"
            >
              Time remaining
              <input
                autoComplete="off"
                className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
                id="nap-duration"
                onChange={(event) => {
                  setDuration(event.target.value)
                  setError(null)
                }}
                placeholder="4d 22h, 5h, 30m"
                value={duration}
              />
              <span className="block text-xs font-semibold text-ink/65">
                Examples: 113h 0m 4s · 4d 22h · 3 days, 5 hours
              </span>
            </label>
          )}

          {mode === 'exact' && (
            <label
              className="block space-y-1.5 font-bold"
              htmlFor="nap-reset-time"
            >
              Reset date and time
              <input
                autoComplete="off"
                className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
                id="nap-reset-time"
                onChange={(event) => {
                  setExactTime(event.target.value)
                  setError(null)
                }}
                placeholder="5/21/2026, 5:29:42 PM"
                value={exactTime}
              />
              <span className="block text-xs font-semibold text-ink/65">
                Use the date and local time shown by Antigravity.
              </span>
            </label>
          )}

          {mode === 'estimate' && (
            <label
              className="block space-y-1.5 font-bold"
              htmlFor="nap-hit-earlier"
            >
              When did you hit the limit?
              <select
                className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
                id="nap-hit-earlier"
                onChange={(event) => {
                  setEarlierHit(event.target.value as EarlierHit)
                  setError(null)
                }}
                value={earlierHit}
              >
                <option value="now">Just now</option>
                <option value="10m">10 minutes ago</option>
                <option value="30m">30 minutes ago</option>
                <option value="1h">1 hour ago</option>
              </select>
              <span className="block text-xs font-semibold text-ink/65">
                This is an estimate based on the account plan.
              </span>
            </label>
          )}

          <label className="block space-y-1.5 font-bold" htmlFor="nap-note">
            Note <span className="font-normal text-ink/60">(optional)</span>
            <input
              className="w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 outline-none focus:ring-2 focus:ring-tabby"
              id="nap-note"
              maxLength={200}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Anything to remember?"
              value={note}
            />
          </label>

          <div
            aria-live="polite"
            className="rounded-2xl border-2 border-ink bg-tabby/40 p-3"
          >
            <p className="font-bold">Preview</p>
            {preview.length > 0 ? (
              <ul className="mt-1 space-y-1 text-sm font-semibold">
                {preview.map((item) => (
                  <li key={item.modelGroupId}>
                    {
                      visibleGroups.find(
                        (group) => group.id === item.modelGroupId,
                      )?.name
                    }
                    : {longDate(item.resetAt)} (
                    <Countdown resetAt={item.resetAt} clock={clock} />)
                    {mode === 'estimate' && (
                      <span aria-label="estimate"> ✱ estimate</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm font-semibold">
                Choose an account, model group and valid time to preview.
              </p>
            )}
          </div>

          {inputResult.error && !error && (
            <p
              className="rounded-xl border-2 border-hiss bg-hiss/15 p-3 text-sm font-bold"
            >
              {errorCopy(inputResult.error)}
            </p>
          )}
          {error && (
            <p
              className="rounded-xl border-2 border-hiss bg-hiss/15 p-3 font-bold"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              className="min-h-12 rounded-2xl border-2 border-ink bg-cream px-5 py-3 font-extrabold shadow-[2px_2px_0_var(--ink)]"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="min-h-12 rounded-2xl border-[2.5px] border-ink bg-tabby px-6 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)] disabled:opacity-60"
              disabled={saving || !account || groupIds.length === 0}
              type="submit"
            >
              {saving
                ? 'Tucking in…'
                : editCooldown
                  ? 'Save changes'
                  : 'Log this nap'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
