import { App as CapacitorApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import type { Settings } from '../../domain/types'

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform()
}

export function isAndroidApp(): boolean {
  return Capacitor.getPlatform() === 'android'
}

export function effectiveTheme(theme: Settings['theme']): 'light' | 'dark' {
  if (theme !== 'system') return theme
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export async function syncSystemBars(
  theme: Settings['theme'],
): Promise<void> {
  if (!isAndroidApp()) return
  const style =
    effectiveTheme(theme) === 'dark'
      ? SystemBarsStyle.Dark
      : SystemBarsStyle.Light
  await SystemBars.setStyle({ style })
}

export function subscribeToAppResume(onResume: () => void): () => void {
  if (!isNativeApp()) {
    const onVisible = () => {
      if (!document.hidden) onResume()
    }
    window.addEventListener('focus', onResume)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('focus', onResume)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }

  let active = true
  let remove: (() => void) | undefined
  void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) onResume()
  }).then((listener) => {
    if (active) remove = () => void listener.remove()
    else void listener.remove()
  })
  return () => {
    active = false
    remove?.()
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  if (isNativeApp()) {
    await Browser.open({ url })
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}