import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { settle } from '../../test/taskListDrag'
import { renderListsPage, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskListsScreen()

function card(): HTMLElement {
  return screen.getByRole('region', { name: 'Listy' })
}

describe('the touch drag activator', () => {
  it('is the row body, not the menu button and not the inbox', async () => {
    viewport(PHONE_WIDTH)
    await renderListsPage()

    expect(
      within(card()).getByText('Praca').closest('[aria-roledescription="sortable"]'),
    ).not.toBeNull()
    const menuButton = screen.getByRole('button', { name: 'Akcje listy „Praca”' })

    expect(menuButton.closest('[aria-roledescription="sortable"]')).toBeNull()
    const inbox = within(card()).getByText('Skrzynka').closest('li')

    expect(inbox?.querySelector('[aria-roledescription="sortable"]')).toBeNull()
  })
})

describe('the touch keyboard activator', () => {
  it('supports the keyboard it announces on the touch path', async () => {
    viewport(PHONE_WIDTH)
    await renderListsPage()

    const activator = within(card()).getByText('Praca').closest('[aria-roledescription="sortable"]')

    expect(activator).not.toBeNull()
    expect(activator?.getAttribute('role')).toBe('button')
    expect(activator?.getAttribute('tabindex')).toBe('0')

    fireEvent.keyDown(activator as HTMLElement, { code: 'Space' })
    await settle()
    await waitFor(() => {
      expect(activator?.getAttribute('aria-pressed')).toBe('true')
      expect(document.querySelector('[aria-live="assertive"]')?.textContent ?? '').toContain(
        'Praca',
      )
    })
  })
})

describe('the touch menu', () => {
  it('opens the phone sheet from the menu button', async () => {
    viewport(PHONE_WIDTH)
    await renderListsPage()

    fireEvent.click(screen.getByRole('button', { name: 'Akcje listy „Praca”' }))
    const sheet = await screen.findByRole('dialog', { name: 'Praca' })
    const moveUp = within(sheet).getByRole<HTMLButtonElement>('button', { name: 'Przenieś wyżej' })

    expect(moveUp.disabled).toBe(true)
    expect(within(sheet).getByRole('button', { name: 'Przenieś niżej' })).toBeTruthy()
  })
})
