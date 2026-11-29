/// <reference types="vite-plugin-pwa/client" />
import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isInstalled(): boolean {
  return (
    (window.matchMedia?.('(display-mode: standalone)').matches ?? false) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function PwaExperience() {
  const [online, setOnline] = useState(() => navigator.onLine)
  const [backOnline, setBackOnline] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null,
  )
  const [installed, setInstalled] = useState(isInstalled)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('catnap-install-dismissed') === 'yes'
    } catch {
      return false
    }
  })
  const [installError, setInstallError] = useState('')
  const [needRefresh, setNeedRefresh] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const [updateError, setUpdateError] = useState('')
  const { updateServiceWorker } = useRegisterSW({
    immediate: true,
    onNeedRefresh: () => setNeedRefresh(true),
    onOfflineReady: () => setOfflineReady(true),
    onRegisterError: () => setUpdateError('App updates could not be checked.'),
  })

  useEffect(() => {
    let onlineTimeout = 0
    const handleOffline = () => {
      setOnline(false)
      setBackOnline(false)
    }
    const handleOnline = () => {
      setOnline(true)
      setBackOnline(true)
      window.clearTimeout(onlineTimeout)
      onlineTimeout = window.setTimeout(() => setBackOnline(false), 3500)
    }
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault()
      if (!isInstalled() && !dismissed)
        setInstallPrompt(event as InstallPromptEvent)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
      setDismissed(false)
    }
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.clearTimeout(onlineTimeout)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [dismissed])

  async function install() {
    if (!installPrompt) return
    const event = installPrompt
    setInstallPrompt(null)
    setInstallError('')
    try {
      await event.prompt()
      const choice = await event.userChoice
      if (choice.outcome === 'accepted') setInstalled(true)
      else {
        setDismissed(true)
        try {
          sessionStorage.setItem('catnap-install-dismissed', 'yes')
        } catch {
          /* The consumed prompt still prevents repeats in this page session. */
        }
      }
    } catch {
      setInstallError('The browser could not open its install prompt.')
    }
  }

  if (Capacitor.isNativePlatform()) return null

  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const showInstructions = !installed && !installPrompt && !dismissed

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pt-2 text-sm sm:px-8">
      <div aria-live="polite" className="flex flex-wrap gap-2">
        {!online && (
          <span
            className="rounded-full border border-ink/35 bg-lavender/60 px-3 py-1 font-bold"
            role="status"
          >
            Offline · your local cats are still here
          </span>
        )}
        {online && backOnline && (
          <span className="rounded-full border border-ink/35 bg-mint px-3 py-1 font-bold">
            Back online
          </span>
        )}
        {offlineReady && (
          <span className="rounded-full border border-ink/35 bg-mint px-3 py-1 font-bold">
            CatNap is ready to open offline
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!installed && installPrompt && (
          <button
            className="rounded-full border-2 border-ink bg-tabby px-4 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
            onClick={() => void install()}
            type="button"
          >
            Install CatNap
          </button>
        )}
        {showInstructions && (
          <details className="relative">
            <summary className="cursor-pointer rounded-full border border-ink/50 bg-cream px-3 py-1.5 font-bold underline decoration-dotted underline-offset-2">
              Install help
            </summary>
            <p className="absolute right-0 top-10 z-20 w-64 rounded-2xl border-2 border-ink bg-cream p-3 shadow-[3px_3px_0_var(--ink)]">
              {ios
                ? 'In Safari, tap Share, then Add to Home Screen.'
                : 'Open your browser menu and choose Install app or Add to Home Screen, if offered.'}
            </p>
          </details>
        )}
        {installed && (
          <span className="rounded-full border border-ink/30 bg-cream px-3 py-1 font-bold text-ink/70">
            Installed
          </span>
        )}
      </div>
      {(needRefresh || updateError || installError) && (
        <div
          aria-live="polite"
          className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-tabby/50 p-3"
          role="status"
        >
          <p className="font-bold">
            {needRefresh
              ? 'A CatNap update is ready.'
              : updateError || installError}
          </p>
          {needRefresh ? (
            <button
              className="rounded-xl border-2 border-ink bg-tabby px-4 py-2 font-extrabold"
              onClick={() => void updateServiceWorker(true)}
              type="button"
            >
              Update and reload
            </button>
          ) : (
            <button
              aria-label="Dismiss message"
              className="rounded-lg border border-ink px-3 py-1 font-bold"
              onClick={() => {
                setUpdateError('')
                setInstallError('')
              }}
              type="button"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </div>
  )
}
