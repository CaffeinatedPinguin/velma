import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect } from 'vitest'

/** Waits for the note inspector to show the note of this title. */
export async function findNoteEditor(title: string): Promise<HTMLInputElement> {
  return waitFor(() => {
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

/** The part of the content the editor selects to show what was appended. */
export function appendedFragment(): string {
  const field = noteContent()
  return field.value.slice(field.selectionStart, field.selectionEnd)
}
