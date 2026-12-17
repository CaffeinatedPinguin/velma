let activeNoteListId: string | null = null

/** The list route the person last opened, used when that list is deleted. */
export function rememberActiveNoteList(listId: string | null): void {
  activeNoteListId = listId
}

export function lastActiveNoteListId(): string | null {
  return activeNoteListId
}

export function resetActiveNoteList(): void {
  activeNoteListId = null
}
