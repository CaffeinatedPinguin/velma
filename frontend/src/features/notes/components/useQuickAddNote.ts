import { useVaultHold } from '../../vault'
import type { SyntheticEvent } from 'react'
import { useState } from 'react'
import type { NoteRequest } from '../../../shared/api/generated/types'
import type { QuickAddModel } from '../../../shared/ui'
import { useCreateNote } from '../api/notes.queries'

/**
 * The quick add of the notes screens: the field is the content, the only
 * required part of a note. A success clears the field only when it still holds
 * the sent text.
 */
export function useQuickAddNote(listId: string | null): QuickAddModel<NoteRequest> {
  const create = useCreateNote()
  const [text, setText] = useState('')

  useVaultHold(text.trim() !== '')

  const send = (request: NoteRequest): void => {
    if (create.isPending) {
      return
    }

    create.mutate(request, {
      onSuccess: () => {
        setText((current) => (current.trim() === request.content ? '' : current))
      },
    })
  }

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    const content = text.trim()

    if (content !== '') {
      send({ title: null, content, tagIds: [], listId })
    }
  }

  return {
    title: text,
    pending: create.isPending,
    failed: create.isError ? create.variables : undefined,
    onChange: setText,
    submit,
    retry: send,
  }
}
