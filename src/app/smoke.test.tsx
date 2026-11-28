import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the CatNap heading', async () => {
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: 'Cat Café' }),
    ).toBeInTheDocument()
  })
})
