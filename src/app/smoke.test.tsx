import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { DEFAULT_MODEL_GROUPS } from '../domain/presets'
import { DEFAULT_SETTINGS } from '../services/storage/PurrcatDatabase'
import { appStore } from '../store/appStore'

describe('App', () => {
  it('renders the CatNap heading', async () => {
    appStore.setState({
      accounts: [],
      cooldowns: [],
      modelGroups: DEFAULT_MODEL_GROUPS,
      planPresets: [],
      settings: { ...DEFAULT_SETTINGS, onboardingComplete: true },
      isLoading: false,
      initialized: true,
      error: null,
    })
    render(<App />)
    expect(
      await screen.findByRole('button', { name: 'CatNap' }),
    ).toBeInTheDocument()
  })
})
