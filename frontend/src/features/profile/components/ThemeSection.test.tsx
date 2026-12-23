import { MantineProvider } from '@mantine/core'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { createAppTheme } from '../../../shared/theme'
import { ThemeSection } from './ThemeSection'

const appTheme = createAppTheme()

function radio(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('radio', { name })
}

function renderThemeSection(): ReturnType<typeof render> {
  return render(
    <MantineProvider
      theme={appTheme.theme}
      cssVariablesResolver={appTheme.cssVariablesResolver}
      defaultColorScheme="auto"
    >
      <ThemeSection />
    </MantineProvider>,
  )
}

beforeEach(async () => {
  window.localStorage.clear()
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('ThemeSection', () => {
  it('changes the color scheme and keeps the choice after a remount', () => {
    const first = renderThemeSection()

    expect(radio('Auto').checked).toBe(true)

    fireEvent.click(radio('Ciemny'))
    expect(radio('Ciemny').checked).toBe(true)

    first.unmount()
    renderThemeSection()
    expect(radio('Ciemny').checked).toBe(true)
  })

  it('restores the default Auto scheme', () => {
    renderThemeSection()

    fireEvent.click(radio('Ciemny'))
    fireEvent.click(screen.getByRole('button', { name: 'Przywróć domyślne: motyw' }))

    expect(radio('Auto').checked).toBe(true)
  })
})
