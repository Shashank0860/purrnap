import type { GroupState } from '../domain/status'
import { Countdown } from './Countdown'

export interface ModelChipProps {
  name: string
  state: GroupState
}

export function ModelChip({ name, state }: ModelChipProps) {
  const napping = state.state === 'napping'
  return (
    <span
      className={`inline-flex min-w-0 flex-wrap items-center gap-x-1.5 rounded-full border border-ink px-3 py-1.5 text-xs font-bold ${napping ? 'bg-lavender' : 'bg-mint'}`}
      role="listitem"
    >
      <span className="break-words">{name}</span>
      <span aria-hidden="true">·</span>
      {napping ? (
        <>
          <span className="sr-only">Napping. </span>
          <Countdown
            className="font-heading text-sm font-semibold tabular-nums"
            label={`${name} reset countdown`}
            resetAt={state.resetAt}
          />
          <span className="text-ink/70">
            Back at{' '}
            <time dateTime={new Date(state.resetAt).toISOString()}>
              {new Date(state.resetAt).toLocaleTimeString(undefined, {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </time>
          </span>
        </>
      ) : (
        <span>Ready</span>
      )}
    </span>
  )
}
