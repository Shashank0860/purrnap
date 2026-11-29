import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Cat } from '../../src/components/Cat'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Cat', () => {
  it.each(['awake', 'half-awake', 'napping', 'just-woke'] as const)(
    'renders the %s state',
    (state) => {
      const { getByRole } = render(
        <Cat state={state} coat="tabby" plan="free" />,
      )
      expect(getByRole('img', { name: /tabby cat/ })).toHaveAttribute(
        'data-state',
        state,
      )
    },
  )

  it.each(['tabby', 'grey', 'black', 'white', 'calico'] as const)(
    'renders the %s coat',
    (coat) => {
      const { getByRole } = render(
        <Cat state="awake" coat={coat} plan="free" />,
      )
      expect(
        getByRole('img', { name: new RegExp(`${coat} cat`) }),
      ).toHaveAttribute('data-coat', coat)
    },
  )

  it('has no accessory for Free, a crown for Pro, and crown plus sparkle for Ultra', () => {
    const free = render(<Cat state="awake" coat="tabby" plan="free" />)
    expect(free.container.querySelector('[data-accessory="crown"]')).toBeNull()
    expect(
      free.container.querySelector('[data-accessory="sparkle"]'),
    ).toBeNull()
    free.unmount()

    const pro = render(<Cat state="awake" coat="tabby" plan="pro" />)
    expect(
      pro.container.querySelector('[data-accessory="crown"]'),
    ).not.toBeNull()
    expect(pro.container.querySelector('[data-accessory="sparkle"]')).toBeNull()
    pro.unmount()

    const ultra = render(<Cat state="awake" coat="tabby" plan="ultra" />)
    expect(
      ultra.container.querySelector('[data-accessory="crown"]'),
    ).not.toBeNull()
    expect(
      ultra.container.querySelector('[data-accessory="sparkle"]'),
    ).not.toBeNull()
  })

  it('animates awake and half-awake states gently', () => {
    const awake = render(<Cat state="awake" coat="tabby" plan="free" />)
    expect(awake.container.querySelector('.cat-tail-wag')).not.toBeNull()
    expect(awake.container.querySelector('.cat-blink')).not.toBeNull()
    awake.unmount()

    const halfAwake = render(
      <Cat state="half-awake" coat="tabby" plan="free" />,
    )
    expect(halfAwake.container.querySelector('.cat-tilt-ear')).not.toBeNull()
    expect(halfAwake.container.querySelector('.cat-blink')).not.toBeNull()
  })

  it('disables animated classes when reduced motion is preferred', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(
        () =>
          ({
            matches: true,
            media: '(prefers-reduced-motion: reduce)',
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList,
      ),
    )
    const { getByRole } = render(
      <Cat state="napping" coat="grey" plan="free" />,
    )
    const cat = getByRole('img', { name: /grey cat/ })
    await waitFor(() =>
      expect(cat).toHaveAttribute('data-reduced-motion', 'true'),
    )
    expect(cat).not.toHaveClass('cat-breathe')
    expect(cat.querySelector('.cat-blink')).toBeNull()
  })
})
