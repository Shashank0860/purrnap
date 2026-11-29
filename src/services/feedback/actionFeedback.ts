import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { Capacitor } from '@capacitor/core'

let context: AudioContext | undefined
let lastFeedbackAt = Number.NEGATIVE_INFINITY
let soundPlaying = false

export async function playActionFeedback(
  soundEnabled: boolean,
  hapticsEnabled = false,
): Promise<void> {
  if ((!soundEnabled && !hapticsEnabled) || typeof window === 'undefined') return
  const now = window.performance?.now() ?? 0
  if (soundPlaying || now - lastFeedbackAt < 300) return
  lastFeedbackAt = now

  if (hapticsEnabled && Capacitor.getPlatform() === 'android') {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined)
  }
  if (!soundEnabled) return

  try {
    const AudioContextConstructor = window.AudioContext
    if (!AudioContextConstructor) return
    context ??= new AudioContextConstructor()
    if (context.state === 'suspended') await context.resume()
    const gain = context.createGain()
    const oscillator = context.createOscillator()
    const now = context.currentTime
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17)
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(660, now)
    oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.075)
    oscillator.connect(gain)
    gain.connect(context.destination)
    soundPlaying = true
    oscillator.addEventListener(
      'ended',
      () => {
        soundPlaying = false
        void oscillator.disconnect()
        void gain.disconnect()
      },
      { once: true },
    )
    oscillator.start(now)
    oscillator.stop(now + 0.18)
  } catch {
    // Audio can be unavailable until the user has interacted with the app.
    soundPlaying = false
  }
}
