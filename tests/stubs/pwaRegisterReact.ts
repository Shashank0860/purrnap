import { useCallback, useEffect, useState } from 'react'
import { vi } from 'vitest'

interface RegisterOptions {
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
}

let latestOptions: RegisterOptions | undefined
export const updateServiceWorkerMock = vi.fn(async (reloadPage?: boolean) => {
  void reloadPage
})

export function useRegisterSW(options: RegisterOptions = {}) {
  const [needRefresh, setNeedRefresh] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  useEffect(() => {
    latestOptions = options
    return () => {
      latestOptions = undefined
    }
  }, [options])
  const updateServiceWorker = useCallback(
    async (reloadPage?: boolean) => updateServiceWorkerMock(reloadPage),
    [],
  )
  return {
    needRefresh: [needRefresh, setNeedRefresh] as const,
    offlineReady: [offlineReady, setOfflineReady] as const,
    updateServiceWorker,
  }
}

export function signalUpdateAvailable() {
  latestOptions?.onNeedRefresh?.()
}

export function signalOfflineReady() {
  latestOptions?.onOfflineReady?.()
}
