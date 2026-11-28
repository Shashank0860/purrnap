import { useEffect, useState } from 'react'
import { SystemClock } from '../services/clock/SystemClock'
import type { Clock } from '../domain/clock'
import { formatRemaining } from './formatRemaining'

const systemClock = new SystemClock()

export interface CountdownProps {
  resetAt: number
  clock?: Clock
  className?: string
  label?: string
}

export function Countdown({
  resetAt,
  clock = systemClock,
  className = '',
  label = 'Time until ready',
}: CountdownProps) {
  const [now, setNow] = useState(() => clock.now())

  useEffect(() => {
    const interval = window.setInterval(() => setNow(clock.now()), 1000)
    return () => window.clearInterval(interval)
  }, [clock])

  const remaining = resetAt - now
  const text = formatRemaining(remaining)
  return (
    <time
      aria-label={`${label}: ${text}`}
      className={className}
      dateTime={new Date(resetAt).toISOString()}
      title={new Date(resetAt).toLocaleString()}
    >
      {text}
    </time>
  )
}
