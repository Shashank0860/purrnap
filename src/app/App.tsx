import { useEffect } from 'react'
import { HomeScreen } from './HomeScreen'
import { useAppStore } from '../store/appStore'

export default function App() {
  const initialize = useAppStore((state) => state.initialize)
  const initialized = useAppStore((state) => state.initialized)
  const isLoading = useAppStore((state) => state.isLoading)
  const error = useAppStore((state) => state.error)
  const settings = useAppStore((state) => state.settings)

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    if (!settings) return
    if (settings.theme === 'system') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.dataset.theme = settings.theme
    }
  }, [settings])

  if (!initialized) {
    if (error && !isLoading) {
      return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-5 text-center">
          <h1 className="font-heading text-4xl font-semibold">
            The café is having a little hiccup
          </h1>
          <p className="font-semibold" role="alert">
            {error}
          </p>
          <button
            className="min-h-12 rounded-2xl border-2 border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)]"
            onClick={() => void initialize()}
            type="button"
          >
            Try again
          </button>
        </main>
      )
    }
    return (
      <main
        aria-busy="true"
        className="flex min-h-screen items-center justify-center px-5 text-center"
        role="status"
      >
        <div>
          <h1 className="font-heading text-4xl font-semibold">
            Waking up the café…
          </h1>
          <p className="mt-2 font-semibold text-ink/65">
            Getting your local cats comfy.
          </p>
        </div>
      </main>
    )
  }

  return <HomeScreen />
}
