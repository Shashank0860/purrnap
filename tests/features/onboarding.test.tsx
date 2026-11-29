import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OnboardingDialog } from '../../src/features/onboarding/OnboardingDialog'

afterEach(cleanup)

describe('OnboardingDialog', () => {
  it('walks through the guide and finishes without forcing additional screens', async () => {
    const onFinish = vi.fn().mockResolvedValue(undefined)
    render(<OnboardingDialog open onFinish={onFinish} />)

    expect(screen.getByRole('heading', { name: 'Keep your model limits straight' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('heading', { name: 'Accounts become cats' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('heading', { name: 'Read the nap, find what is ready' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /napping/ })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start tracking' }))
    await waitFor(() => expect(onFinish).toHaveBeenCalledOnce())
  })

  it('lets the user skip and closes on Escape while restoring focus', async () => {
    function Example() {
      const [open, setOpen] = useState(false)
      const onFinish = vi.fn().mockResolvedValue(undefined)
      return (
        <>
          <button onClick={() => setOpen(true)}>Open guide</button>
          <OnboardingDialog open={open} onFinish={async () => {
            await onFinish()
            setOpen(false)
          }} />
        </>
      )
    }
    render(<Example />)
    const opener = screen.getByRole('button', { name: 'Open guide' })
    opener.focus()
    fireEvent.click(opener)
    expect(screen.getByRole('heading', { name: 'Keep your model limits straight' })).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(opener).toHaveFocus())
  })
})
