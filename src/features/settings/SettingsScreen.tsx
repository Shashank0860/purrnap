import { useEffect, useRef, useState } from 'react'
import type { ModelGroup, Plan, Settings } from '../../domain/types'
import { makeBackup, parseBackup } from '../../services/storage/backup'
import { exportBackupFile } from '../../services/storage/backupActions'
import type { PermissionState } from '../../services/notifications/NotificationScheduler'
import { notificationScheduler } from '../../services/notifications/platformNotificationScheduler'
import {
  isAndroidApp,
  isNativeApp,
  subscribeToAppResume,
} from '../../services/platform/capacitorRuntime'
import { useAppStore } from '../../store/appStore'

const plans: Plan[] = ['free', 'pro', 'ultra']
const card =
  'rounded-3xl border-[2.5px] border-ink bg-cream p-4 shadow-[3px_3px_0_var(--ink)] sm:p-6'

export function SettingsScreen({
  onRequestOnboarding,
}: {
  onRequestOnboarding?: () => void
}) {
  const accounts = useAppStore((s) => s.accounts)
  const cooldowns = useAppStore((s) => s.cooldowns)
  const groups = useAppStore((s) => s.modelGroups)
  const presets = useAppStore((s) => s.planPresets)
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const updateGroups = useAppStore((s) => s.updateModelGroups)
  const updatePresets = useAppStore((s) => s.updatePlanPresets)
  const replace = useAppStore((s) => s.replaceAllData)
  const reset = useAppStore((s) => s.resetData)
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [permission, setPermission] = useState<PermissionState>('default')
  const [exactAlarm, setExactAlarm] = useState<PermissionState>('unsupported')

  useEffect(() => {
    let active = true
    const refreshPermissions = () => {
      void Promise.all([
        notificationScheduler.getPermissionState(),
        notificationScheduler.getExactAlarmState(),
      ]).then(([display, exact]) => {
        if (active) {
          setPermission(display)
          setExactAlarm(exact)
        }
      })
    }
    refreshPermissions()
    const unsubscribe = subscribeToAppResume(refreshPermissions)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  if (!settings) return null

  const reminders = cooldowns.flatMap((cooldown) => {
    const account = accounts.find(
      (item) => item.id === cooldown.accountId && !item.archived,
    )
    const group = groups.find((item) => item.id === cooldown.modelGroupId)
    return account && group
      ? [{ cooldown, accountName: account.nickname, groupName: group.name }]
      : []
  })
  const change = (patch: Partial<Settings>) =>
    void updateSettings({ ...settings, ...patch })
      .then(() => setMessage('Settings saved.'))
      .catch((e: unknown) =>
        setMessage(e instanceof Error ? e.message : 'Could not save settings.'),
      )
  const timeString = (n: number) =>
    `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
  const minute = (s: string) => {
    const [h, m] = s.split(':').map(Number)
    return h * 60 + m
  }
  const requestNotifications = async () => {
    try {
      const state = await notificationScheduler.requestPermission()
      setPermission(state)
      if (state === 'granted') {
        await notificationScheduler.reconcileAll(reminders, settings)
        setMessage(
          isNativeApp()
            ? 'Notifications allowed. Active reset reminders are scheduled on this device.'
            : 'Notifications allowed. Reminders run while this tab is open.',
        )
      } else {
        setMessage(
          state === 'unsupported'
            ? 'This device does not support local notifications.'
            : 'Notifications are not allowed. Change this in your device settings.',
        )
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not request notifications.',
      )
    }
  }
  const requestExactAlarms = async () => {
    try {
      const state = await notificationScheduler.requestExactAlarmPermission()
      setExactAlarm(state)
      await notificationScheduler.reconcileAll(reminders, settings)
      setMessage(
        state === 'granted'
          ? 'Precise reset reminders are allowed.'
          : 'Android may deliver reminders later when precise alarm access is unavailable.',
      )
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not open alarm settings.',
      )
    }
  }
  const sendTestNotification = async () => {
    try {
      await notificationScheduler.sendTestNotification(settings)
      setMessage(
        isNativeApp()
          ? 'A local test reminder is scheduled for one second from now.'
          : 'Test notification sent.',
      )
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not send a test reminder.')
    }
    }
  const editGroup = (id: string, patch: Partial<ModelGroup>) =>
    void updateGroups(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)))
      .then(() => setMessage('Model list saved.'))
      .catch((e: unknown) => setMessage(String(e)))
  const addGroup = () =>
    void updateGroups([
      ...groups,
      {
        id: crypto.randomUUID(),
        name: 'New model group',
        models: [],
        sortOrder: groups.length,
        hidden: false,
      },
    ])
      .then(() => setMessage('Model group added.'))
      .catch((e: unknown) => setMessage(String(e)))
  const updatePreset = (plan: Plan, modelGroupId: string, hours: number) => {
    const next = presets.filter(
      (p) => !(p.plan === plan && p.modelGroupId === modelGroupId),
    )
    if (hours > 0)
      next.push({ plan, modelGroupId, cooldownMs: hours * 3_600_000 })
    void updatePresets(next)
      .then(() => setMessage('Plan presets saved.'))
      .catch((e: unknown) => setMessage(String(e)))
  }
  async function importFile(selected?: File) {
    if (!selected) return
    try {
      const data = parseBackup(await selected.text())
      if (!window.confirm('Replace all local CatNap data with this backup?'))
        return
      await replace(data)
      setMessage('Backup imported.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not import backup.')
    } finally {
      if (file.current) file.current.value = ''
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[.17em] text-ink/60">
          Make it yours
        </p>
        <h1 className="font-heading text-4xl font-semibold">Settings</h1>
        <p className="mt-1 font-semibold text-ink/70">
          Preferences and local backup for this device.
        </p>
      </header>
      {message && (
        <p
          className="rounded-xl border-2 border-ink bg-mint/70 p-3 font-bold"
          role="status"
        >
          {message}
        </p>
      )}
      <section className={card}>
        <h2 className="font-heading text-2xl">Look & feel</h2>
        <label className="mt-3 flex flex-wrap items-center justify-between gap-2 font-bold">
          Theme
          <select
            className="rounded-xl border-2 border-ink bg-cream px-3 py-2"
            aria-label="Theme"
            value={settings.theme}
            onChange={(e) =>
              change({ theme: e.target.value as Settings['theme'] })
            }
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </section>
      {onRequestOnboarding && (
        <section className={card}>
          <h2 className="font-heading text-2xl">Getting started</h2>
          <p className="mt-1 text-sm font-semibold text-ink/70">
            Revisit the short guide to accounts, cooldowns, and local backups.
          </p>
          <button
            className="mt-3 min-h-11 rounded-xl border-2 border-ink bg-tabby px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={onRequestOnboarding}
            type="button"
          >
            Show getting started guide
          </button>
        </section>
      )}
      <section className={card}>
        <h2 className="font-heading text-2xl">Meows</h2>
        <p className="mt-1 text-sm font-semibold text-ink/70">
          {isNativeApp()
            ? 'Reset reminders are scheduled on this device and work offline. Android may delay them when precise alarm access is unavailable.'
            : 'Browser reminders run while this tab is open. Add a calendar event for alerts when CatNap is closed.'}
        </p>
        <p className="mt-3 font-bold">
          Permission: <span className="capitalize">{permission}</span>
        </p>
        {isAndroidApp() && (
          <div className="mt-2 rounded-xl border border-ink/25 p-3">
            <p className="font-bold">
              Precise alarm access:{' '}
              <span className="capitalize">{exactAlarm}</span>
            </p>
            {permission === 'granted' && exactAlarm !== 'granted' && (
              <button
                className="mt-2 rounded-xl border-2 border-ink bg-cream px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
                onClick={() => void requestExactAlarms()}
                type="button"
              >
                Allow precise reminders
              </button>
            )}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            className="rounded-xl border-2 border-ink bg-tabby px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={() => void requestNotifications()}
            type="button"
          >
            Allow notifications
          </button>
          <button
            className="rounded-xl border-2 border-ink bg-cream px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={() => void sendTestNotification()}
            type="button"
          >
            Send test
          </button>
        </div>
        <label className="mt-4 block font-bold">
          Remind me
          <select
            className="ml-3 rounded-xl border-2 border-ink bg-cream px-3 py-2"
            value={settings.notifyLeadMs}
            onChange={(e) => change({ notifyLeadMs: Number(e.target.value) })}
          >
            <option value={0}>At reset time</option>
            <option value={300000}>5 minutes before</option>
            <option value={600000}>10 minutes before</option>
            <option value={1800000}>30 minutes before</option>
          </select>
        </label>
        <fieldset className="mt-4">
          <legend className="font-bold">Quiet hours</legend>
          <label className="mr-3 inline-flex items-center gap-2">
            From
            <input
              aria-label="Quiet hours from"
              className="rounded-lg border-2 border-ink bg-cream p-2"
              type="time"
              value={timeString(settings.quietHours?.fromMin ?? 1320)}
              onChange={(e) =>
                change({
                  quietHours: {
                    fromMin: minute(e.target.value),
                    toMin: settings.quietHours?.toMin ?? 420,
                  },
                })
              }
            />
          </label>
          <label className="inline-flex items-center gap-2">
            To
            <input
              aria-label="Quiet hours to"
              className="rounded-lg border-2 border-ink bg-cream p-2"
              type="time"
              value={timeString(settings.quietHours?.toMin ?? 420)}
              onChange={(e) =>
                change({
                  quietHours: {
                    fromMin: settings.quietHours?.fromMin ?? 1320,
                    toMin: minute(e.target.value),
                  },
                })
              }
            />
          </label>
          <button
            className="ml-3 rounded-lg border border-ink px-3 py-2 font-bold"
            onClick={() => change({ quietHours: undefined })}
            type="button"
          >
            Off
          </button>
        </fieldset>
        <label className="mt-3 flex items-center gap-2 font-bold">
          <input
            checked={settings.sound}
            onChange={(e) => change({ sound: e.target.checked })}
            type="checkbox"
          />
          Gentle sounds for saved actions and Android reminders
        </label>
        {isAndroidApp() && (
          <label className="mt-3 flex items-center gap-2 font-bold">
            <input
              checked={settings.haptics ?? false}
              onChange={(e) => change({ haptics: e.target.checked })}
              type="checkbox"
            />
            Light haptics after saved actions and when a cat wakes
          </label>
        )}
      </section>
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Model groups</h2>
          <button
            className="rounded-xl border-2 border-ink bg-tabby px-3 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={addGroup}
            type="button"
          >
            + Add group
          </button>
        </div>
        <p className="mb-3 mt-1 text-sm font-semibold text-ink/70">
          Edit names and the model labels shown on account cards. Hide retired
          groups to preserve their history.
        </p>
        {groups.map((group) => (
          <div
            className="my-3 rounded-2xl border border-ink/30 p-3"
            key={group.id}
          >
            <label className="block font-bold">
              Group name
              <input
                className="mt-1 w-full rounded-xl border-2 border-ink bg-cream px-3 py-2"
                value={group.name}
                onChange={(e) => editGroup(group.id, { name: e.target.value })}
              />
            </label>
            <label className="mt-2 block font-bold">
              Models, one per line
              <textarea
                className="mt-1 w-full rounded-xl border-2 border-ink bg-cream px-3 py-2"
                rows={2}
                value={group.models.join('\n')}
                onChange={(e) =>
                  editGroup(group.id, {
                    models: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <label className="mt-2 flex items-center gap-2 font-bold">
              <input
                checked={group.hidden}
                onChange={(e) =>
                  editGroup(group.id, { hidden: e.target.checked })
                }
                type="checkbox"
              />
              Hidden (retired)
            </label>
          </div>
        ))}
      </section>
      <section className={card}>
        <h2 className="font-heading text-2xl">Estimate presets</h2>
        <p className="mb-3 text-sm font-semibold text-ink/70">
          Approximate hours used only by the Estimate logging mode. Leave as 0
          for no preset.
        </p>
        <div className="space-y-4">
          {plans.map((plan) => (
            <fieldset key={plan}>
              <legend className="font-heading text-xl capitalize">
                {plan}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {groups.map((group) => (
                  <label
                    className="flex items-center justify-between gap-2 rounded-xl border border-ink/25 p-2 text-sm font-bold"
                    key={group.id}
                  >
                    {group.name}
                    <input
                      aria-label={`${plan} ${group.name} estimate hours`}
                      className="w-20 rounded-lg border-2 border-ink bg-cream px-2 py-1"
                      min="0"
                      step="0.5"
                      type="number"
                      value={
                        (presets.find(
                          (p) => p.plan === plan && p.modelGroupId === group.id,
                        )?.cooldownMs ?? 0) / 3_600_000
                      }
                      onChange={(e) =>
                        updatePreset(
                          plan,
                          group.id,
                          Math.max(0, Number(e.target.value)),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>
      <section className={card}>
        <h2 className="font-heading text-2xl">Local data</h2>
        <p className="my-2 font-semibold text-ink/70">
          Data stays on this device. Save a JSON copy before clearing app data or
          moving between the web app and Android.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            className="rounded-xl border-2 border-ink bg-tabby px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={() =>
              void exportBackupFile(
                JSON.stringify(
                  makeBackup({ accounts, cooldowns, groups, presets, settings }),
                  null,
                  2,
                ),
              ).catch((error: unknown) =>
                setMessage(error instanceof Error ? error.message : 'Could not export backup.'),
              )
            }
            type="button"
          >
            Export JSON
          </button>
          <button
            className="rounded-xl border-2 border-ink bg-cream px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={() => file.current?.click()}
            type="button"
          >
            Import JSON
          </button>
          <input
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void importFile(e.target.files?.[0])}
            ref={file}
            type="file"
          />
          <button
            className="rounded-xl border-2 border-hiss px-4 py-2 font-extrabold text-hiss"
            onClick={() => {
              if (
                window.confirm(
                  'Delete all accounts and cooldowns and restore default groups and settings?',
                )
              )
                void reset()
                  .then(() => setMessage('Local data reset.'))
                  .catch((e: unknown) => setMessage(String(e)))
            }}
            type="button"
          >
            Reset all data
          </button>
        </div>
      </section>
    </div>
  )
}
