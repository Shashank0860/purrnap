import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { Capacitor } from '@capacitor/core'

export async function playActionFeedback(enabled: boolean): Promise<void> {
  if (!enabled || typeof window === 'undefined') return
  if (Capacitor.getPlatform() === 'android') {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined)
  }

  try {
    const context = new AudioContext()
    const gain = context.createGain()
    const oscillator = context.createOscillator()
    const now = context.currentTime
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(660, now)
    oscillator.frequency.setValueAtTime(880, now + 0.075)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + 0.19)
    window.setTimeout(() => void context.close().catch(() => undefined), 250)
  } catch {
    // Audio can be unavailable until the user has interacted with the app.
  }
}