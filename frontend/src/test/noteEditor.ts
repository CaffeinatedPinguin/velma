import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect } from 'vitest'

/** Waits for the note of this title, leaving the preview for the editor. */
export async function findNoteEditor(title: string): Promise<HTMLInputElement> {
  return waitFor(() => {
    const edit = screen.queryByRole('button', { name: 'Edytuj' })

    if (edit !== null) {
      fireEvent.click(edit)
    }

    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

    expect(input.value).toBe(title)

    return input
  })
}

export async function openNote(title: string): Promise<HTMLInputElement> {
  fireEvent.click(await screen.findByText(title))

  return findNoteEditor(title)
}

export function noteContent(): HTMLTextAreaElement {
  return screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Treść' })
}

/** The part of the preview marked to show what was appended. */
export function appendedFragment(): string {
  return screen.getByTestId('appended-fragment').textContent
}
