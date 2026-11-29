import { useEffect, useRef, useState } from 'react'
import { Cat } from '../../components/Cat'
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility'

const steps = [
  {
    title: 'Keep your model limits straight',
    body: 'Purrnap tracks when each account can use a model again, so you can pick a ready account instead of waiting around.',
    state: 'awake',
  },
  {
    title: 'Accounts become cats',
    body: 'Adopt a cat for each account. When a model limit hits, choose Nap time and log the countdown, exact reset time, or a plan estimate.',
    state: 'half-awake',
  },
  {
    title: 'Read the nap, find what is ready',
    body: 'Each model chip says Ready or shows its countdown. Use “I need” to find an account with a model available. Your data stays on this device; export a JSON backup before clearing app data or moving between web and Android.',
    state: 'napping',
  },
] as const

export interface OnboardingDialogProps {
  open: boolean
  onFinish: () => Promise<void>
}

export function OnboardingDialog({ open, onFinish }: OnboardingDialogProps) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const dialogRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  useDialogAccessibility(open, dialogRef, () => void finish())

  useEffect(() => {
    if (open) headingRef.current?.focus()
  }, [open, step])

  async function finish() {
    setError('')
    try {
      await onFinish()
      setStep(0)
    } catch {
      setError('Could not save this setting. Please try again.')
    }
  }

  if (!open) return null
  const current = steps[step]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 sm:items-center sm:p-5">
      <section
        aria-describedby="onboarding-description"
        aria-labelledby="onboarding-title"
        aria-modal="true"
        className="max-h-[calc(100dvh-0.5rem)] w-full max-w-lg overflow-y-auto rounded-t-3xl border-[2.5px] border-ink bg-cream p-5 shadow-[4px_4px_0_var(--ink)] sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-3xl sm:p-7"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex items-start gap-4">
          <Cat
            coat="tabby"
            plan="free"
            state={current.state}
          />
          <div className="min-w-0 flex-1">
            <p
              aria-live="polite"
              className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink/65"
            >
              Getting started · Step {step + 1} of {steps.length}
            </p>
            <h2
              className="mt-1 font-heading text-2xl font-semibold sm:text-3xl"
              id="onboarding-title"
              ref={headingRef}
              tabIndex={-1}
            >
              {current.title}
            </h2>
          </div>
        </header>
        <p
          className="mt-4 font-semibold leading-relaxed"
          id="onboarding-description"
        >
          {current.body}
        </p>
        {error && (
          <p
            className="mt-4 rounded-xl border-2 border-hiss bg-hiss/15 p-3 font-bold"
            role="alert"
          >
            {error}
          </p>
        )}
        <footer className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            className="min-h-11 rounded-xl border-2 border-ink bg-cream px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)]"
            onClick={() => void finish()}
            type="button"
          >
            Skip guide
          </button>
          {step < steps.length - 1 ? (
            <button
              className="min-h-11 rounded-xl border-2 border-ink bg-tabby px-5 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
              onClick={() => setStep((value) => value + 1)}
              type="button"
            >
              Continue
            </button>
          ) : (
            <button
              className="min-h-11 rounded-xl border-2 border-ink bg-tabby px-5 py-2 font-extrabold shadow-[2px_2px_0_var(--ink)]"
              onClick={() => void finish()}
              type="button"
            >
              Start tracking
            </button>
          )}
        </footer>
      </section>
    </div>
  )
}
