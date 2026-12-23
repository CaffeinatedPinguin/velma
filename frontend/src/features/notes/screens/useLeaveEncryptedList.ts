import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useVaultSession } from '../../vault'
import { useNoteLists } from '../api/notes.queries'
import { NoteRoutePath } from '../model'

/** The screen of an encrypted list returns to all notes when the session locks. */
export function useLeaveEncryptedList(listId: string | null): void {
  const locked = useVaultSession() === null
  const lists = useNoteLists()
  const navigate = useNavigate()
  const encrypted = lists.data?.find((list) => list.id === listId)?.encrypted === true
  // The list disappears from the answer on lock, so its kind is remembered.
  const [seen, setSeen] = useState<string | null>(null)

  if (encrypted && seen !== listId) {
    setSeen(listId)
  }

  const leave = locked && listId !== null && seen === listId

  useEffect(() => {
    if (leave) {
      void navigate({ to: NoteRoutePath.NOTES })
    }
  }, [leave, navigate])
}
