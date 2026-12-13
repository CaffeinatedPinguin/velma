import { cleanup, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { renderWithProviders } from './providers'

const KEY = 'auth.login.sessionExpired.message'
const SCRIPT = '<script>window.__xss = true</script>'

function Interpolated(): ReactElement {
  const { t } = useTranslation()
  return <p data-testid="message">{t(KEY, { target: SCRIPT })}</p>
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

describe('i18n interpolation', () => {
  it('renders a parameter with a script tag as text, not as an element', () => {
    const { container } = renderWithProviders(<Interpolated />)

    const message = screen.getByTestId('message')
    expect(message.textContent).toContain(SCRIPT)
    expect(message.innerHTML).toContain('&lt;script')
    expect(container.querySelector('script')).toBeNull()
    expect(message.childNodes).toHaveLength(1)
    expect(message.firstChild?.nodeType).toBe(Node.TEXT_NODE)
  })
})
