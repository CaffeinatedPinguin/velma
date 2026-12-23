import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../app/i18n'
import { DEFAULT_LANGUAGE } from '../i18n/language'
import { renderWithProviders } from '../../test/providers'
import { CopyValueButton } from './CopyValueButton'

beforeEach(async () => {
  await i18n.changeLanguage(DEFAULT_LANGUAGE)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('CopyValueButton', () => {
  it('copies the value and says it was copied', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderWithProviders(<CopyValueButton value="PL61109010140000071219812874" what="numer konta" />)

    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj: numer konta' }))

    expect(writeText).toHaveBeenCalledWith('PL61109010140000071219812874')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Skopiowano' })).toBeTruthy()
    })
  })
})
