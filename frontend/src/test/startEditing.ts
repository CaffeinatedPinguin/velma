import { fireEvent, screen } from '@testing-library/react'

/** A task or a note opens as a preview; "Edytuj" turns it into the form. */
export async function startEditing(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Edytuj' }))
}
