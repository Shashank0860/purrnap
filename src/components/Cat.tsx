import { useEffect, useState } from 'react'
import type { AccountStatus } from '../domain/status'
import type { Coat, Plan } from '../domain/types'

export interface CatProps {
  state: 'awake' | 'half-awake' | 'napping' | 'just-woke'
  coat: Coat
  plan: Plan
}

const coatColors: Record<Coat, { base: string; patch?: string }> = {
  tabby: { base: 'var(--tabby)' },
  grey: { base: '#918D9B' },
  black: { base: '#48414D' },
  white: { base: 'var(--cream)' },
  calico: { base: 'var(--cream)', patch: 'var(--tabby)' },
}

function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  )

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const update = () => setReducedMotion(query.matches)
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])

  return reducedMotion
}

export function Cat({ state, coat, plan }: CatProps) {
  const reducedMotion = useReducedMotion()
  const colors = coatColors[coat]
  const motionClass = reducedMotion
    ? ''
    : state === 'awake'
      ? 'cat-tail-wag'
      : state === 'napping'
        ? 'cat-breathe'
        : state === 'just-woke'
          ? 'cat-wake-bounce'
          : ''

  return (
    <svg
      aria-label={`${coat} cat, ${state.replace('-', ' ')}${plan === 'free' ? '' : `, ${plan} plan`}`}
      className={`cat-illustration ${motionClass}`}
      data-coat={coat}
      data-state={state}
      data-reduced-motion={reducedMotion}
      role="img"
      viewBox="0 0 160 170"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g className={motionClass === 'cat-tail-wag' ? 'cat-tail-wag' : undefined}>
        <path
          d="M108 128c25 5 33 22 26 31-5 7-15 5-18-2"
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeWidth="9"
        />
        <path
          d="M118 130c19 5 23 16 17 23-3 3-8 3-11-1"
          fill="none"
          stroke={colors.base}
          strokeLinecap="round"
          strokeWidth="5"
        />
      </g>
      <ellipse cx="80" cy="128" rx="38" ry="25" fill="var(--ink)" />
      <ellipse cx="80" cy="126" rx="34" ry="22" fill={colors.base} />
      {coat === 'tabby' && (
        <g
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeWidth="3"
        >
          <path d="M63 119c5 5 5 11 2 15M80 116c4 6 4 13 0 18M97 119c-5 5-5 11-2 15" />
        </g>
      )}
      {coat === 'calico' && (
        <g fill={colors.patch}>
          <path d="M51 123c6-9 16-10 21-2l-2 10c-8 3-15 1-19-8Z" />
          <path d="M90 133c2-8 10-11 18-6l-3 10c-5 5-11 4-15-4Z" />
        </g>
      )}
      <ellipse cx="65" cy="145" rx="13" ry="8" fill="var(--ink)" />
      <ellipse cx="65" cy="143" rx="10" ry="6" fill={colors.base} />
      <ellipse cx="95" cy="145" rx="13" ry="8" fill="var(--ink)" />
      <ellipse cx="95" cy="143" rx="10" ry="6" fill={colors.base} />

      <g className={state === 'half-awake' ? 'cat-tilt-ear' : undefined}>
        <path d="M48 57 51 23q1-7 7-2l24 27Z" fill="var(--ink)" />
        <path d="m56 48 1-16q0-3 3-1l12 14Z" fill="var(--nose)" />
      </g>
      <path d="m88 48 23-27q5-5 7 2l5 34Z" fill="var(--ink)" />
      <path d="m97 44 12-13q3-2 3 1l2 17Z" fill="var(--nose)" />

      <circle cx="80" cy="71" r="42" fill="var(--ink)" />
      <circle cx="80" cy="69" r="38" fill={colors.base} />
      {coat === 'tabby' && (
        <g
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeWidth="3"
        >
          <path d="M75 36c-1 6-4 9-8 12M83 35c0 6 2 10 6 13M92 39c2 5 5 7 9 9" />
        </g>
      )}
      {coat === 'calico' && (
        <g fill={colors.patch}>
          <path d="M47 52c7-12 18-14 26-5l-1 15c-9 8-19 5-25-10Z" />
          <path d="M94 84c4-10 15-13 23-5-2 12-9 18-20 16Z" />
        </g>
      )}

      {state === 'awake' && (
        <g
          className={reducedMotion ? undefined : 'cat-blink'}
          fill="var(--ink)"
        >
          <ellipse cx="66" cy="68" rx="4" ry="6" />
          <ellipse cx="94" cy="68" rx="4" ry="6" />
        </g>
      )}
      {state === 'half-awake' && (
        <g
          className={reducedMotion ? undefined : 'cat-blink'}
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeWidth="4"
        >
          <path d="M60 69q6 10 12 0" />
          <path d="M87 70q7-7 14 0" />
        </g>
      )}
      {state === 'napping' && (
        <g fill="none" stroke="var(--ink)" strokeLinecap="round" strokeWidth="4">
          <path d="m60 68 12 5m0-5-12 5m28-5 12 5m0-5-12 5" />
        </g>
      )}
      {state === 'just-woke' && (
        <g
          className={reducedMotion ? undefined : 'cat-blink'}
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeWidth="4"
        >
          <path d="M60 69q6-7 12 0m16 0q6-7 12 0" />
        </g>
      )}

      <path d="m76 82 4-3 4 3-4 4Z" fill="var(--nose)" />
      <path
        d={
          state === 'napping'
            ? 'M80 86v4m0 0q-5 4-9 0m9 0q5 4 9 0'
            : 'M80 86v4m0 0q-5 6-9 0m9 0q5 6 9 0'
        }
        fill="none"
        stroke="var(--ink)"
        strokeLinecap="round"
        strokeWidth="2.5"
      />
      <path
        d="M54 84 42 82m13 8-13 1m64-7 12-2m-13 9 13 1"
        stroke="var(--ink)"
        strokeLinecap="round"
        strokeWidth="2"
      />

      {plan !== 'free' && (
        <g
          aria-label="Crown"
          className={
            !reducedMotion && state === 'just-woke'
              ? 'cat-crown-pop'
              : undefined
          }
          data-accessory="crown"
        >
          <path
            d="m57 27 4-13 9 8 10-13 10 13 9-8 4 13Z"
            fill="var(--tabby)"
            stroke="var(--ink)"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />
          <path
            d="M60 29h40"
            stroke="var(--ink)"
            strokeLinecap="round"
            strokeWidth="3"
          />
        </g>
      )}
      {plan === 'ultra' && (
        <path
          d="m121 28 2-7 2 7 7 2-7 2-2 7-2-7-7-2Z"
          data-accessory="sparkle"
          fill="var(--nose)"
          stroke="var(--ink)"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      )}
      {state === 'napping' && (
        <g
          className={!reducedMotion ? 'cat-z-float' : undefined}
          fill="var(--lavender)"
          fontFamily="Fredoka, sans-serif"
          fontWeight="600"
        >
          <text fontSize="15" x="120" y="65">
            z
          </text>
          <text fontSize="11" x="133" y="52">
            z
          </text>
        </g>
      )}
      {state === 'just-woke' && (
        <text
          fill="var(--tabby)"
          fontFamily="Fredoka, sans-serif"
          fontSize="25"
          fontWeight="700"
          stroke="var(--ink)"
          strokeWidth="1"
          x="119"
          y="38"
        >
          !
        </text>
      )}
    </svg>
  )
}

export type CatMood = AccountStatus['mood']
