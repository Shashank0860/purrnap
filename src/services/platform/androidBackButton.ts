import { useEffect, useRef } from 'react'
import { Capacitor } from '@capacitor/core'

const handlers: Array<() => boolean> = []

export function registerAndroidBackHandler(handler: () => boolean): () => void {
  handlers.push(handler)
  return () => {
    const index = handlers.lastIndexOf(handler)
    if (index >= 0) handlers.splice(index, 1)
  }
}

export function dispatchAndroidBackButton(): boolean {
  for (let index = handlers.length - 1; index >= 0; index--) {
    if (handlers[index]()) return true
  }
  return false
}

export function useAndroidBackHandler(
  handler: () => void,
  active: boolean,
): void {
  const latestHandler = useRef(handler)
  useEffect(() => {
    latestHandler.current = handler
  }, [handler])

  useEffect(() => {
    if (!active || Capacitor.getPlatform() !== 'android') return
    return registerAndroidBackHandler(() => {
      latestHandler.current()
      return true
    })
  }, [active])
}
