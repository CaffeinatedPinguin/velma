import type { UseMutationResult } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { NoteRequest, NoteResponse } from '../../../shared/api/generated/types'
import { useCreateNote, useNoteLists, useUpdateNote } from '../api/notes.queries'
import type { CrossingTarget } from '../lists/CrossingConfirm'
import { useMoveNote } from '../lists/noteLists.queries'
import { isEncrypted, isNoteListId, normalizeNoteTitle } from '../model'
import type { NoteDraftValues } from '../model'

interface NoteSaveOptions {
  readonly note: NoteResponse | null
  readonly listId: string | null
  readonly values: NoteDraftValues
  /** The text or the tags differ from the stored note. */
  readonly contentChanged: boolean
  readonly listChanged: boolean
  readonly canSave: boolean
  readonly onSaved: (note: NoteResponse) => void
}

export interface NoteSaveModel {
  /** Set while a save that encrypts or decrypts the note waits for the confirmation. */
  readonly crossing: CrossingTarget | null
  readonly confirmCrossing: () => void
  readonly cancelCrossing: () => void
  readonly pending: boolean
  readonly saveError: string | null
  readonly canSubmit: boolean
  readonly submit: () => void
}

interface SaveCallbacks {
  readonly onSuccess: (saved: NoteResponse) => void
  readonly onError: (error: Error) => void
}

function runMutation<TVariables>(
  mutation: UseMutationResult<NoteResponse, Error, TVariables>,
  request: TVariables,
  callbacks: SaveCallbacks,
  inFlight: RefObject<boolean>,
): void {
  inFlight.current = true
  mutation.mutate(request, {
    onSuccess: (saved) => {
      inFlight.current = false
      callbacks.onSuccess(saved)
    },
    onError: (error) => {
      inFlight.current = false
      callbacks.onError(error)
    },
  })
}

function validListId(listId: string | null): string | null {
  return listId !== null && isNoteListId(listId) ? listId : null
}

function noteBody(values: NoteDraftValues, listId?: string | null): NoteRequest {
  const body: NoteRequest = {
    title: normalizeNoteTitle(values.title),
    content: values.content,
    tagIds: [...values.tagIds],
  }

  return listId === undefined ? body : { ...body, listId }
}

/**
 * An update keeps the list, so a changed list is a second request. A note on its
 * way into an encrypted list moves first: the edited text must not be sent
 * readable on the way.
 */
function useStoredNoteSave(options: NoteSaveOptions, encrypting: boolean) {
  const update = useUpdateNote()
  const move = useMoveNote()
  const save = (note: NoteResponse, callbacks: SaveCallbacks, inFlight: RefObject<boolean>) => {
    const { listId, values, contentChanged, listChanged } = options
    const then = (next: () => void): SaveCallbacks => ({ ...callbacks, onSuccess: next })
    const moveNote = (done: SaveCallbacks): void => {
      runMutation(move, { id: note.id, listId: validListId(listId) }, done, inFlight)
    }
    const updateNote = (done: SaveCallbacks): void => {
      runMutation(update, { id: note.id, request: noteBody(values) }, done, inFlight)
    }

    if (!contentChanged) {
      moveNote(callbacks)
    } else if (!listChanged) {
      updateNote(callbacks)
    } else if (encrypting) {
      moveNote(
        then(() => {
          updateNote(callbacks)
        }),
      )
    } else {
      updateNote(
        then(() => {
          moveNote(callbacks)
        }),
      )
    }
  }

  return { save, pending: update.isPending || move.isPending }
}

/** The confirmation a save needs when it changes what the server can read. */
function useCrossing({ note, listId, listChanged }: NoteSaveOptions) {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const [asking, setAsking] = useState(false)
  const list = lists.data?.find((item) => item.id === listId)
  const encrypted = list?.encrypted === true
  const needed = note !== null && listChanged && encrypted !== isEncrypted(note)
  const target = { name: list?.name ?? t('notes.detail.inboxName'), encrypted }

  return {
    needed,
    encrypting: needed && encrypted,
    target: asking ? target : null,
    ask: (): void => {
      setAsking(true)
    },
    close: (): void => {
      setAsking(false)
    },
  }
}

function useSaveError() {
  const { t } = useTranslation()
  const [saveError, setSaveError] = useState<string | null>(null)

  return {
    saveError,
    clear: (): void => {
      setSaveError(null)
    },
    fail: (error: Error): void => {
      const attached =
        error instanceof ApiException && error.code === ErrorCode.NOTE_HAS_ATTACHMENTS

      setSaveError(t(attached ? 'notes.error.note_has_attachments' : 'notes.editor.saveError'))
    },
  }
}

export function useNoteSave(options: NoteSaveOptions): NoteSaveModel {
  const createMutation = useCreateNote()
  const crossing = useCrossing(options)
  const stored = useStoredNoteSave(options, crossing.encrypting)
  const { saveError, clear, fail } = useSaveError()
  const inFlight = useRef(false)
  const { note, listId, values, canSave, onSaved } = options
  const pending = createMutation.isPending || stored.pending

  const send = (): void => {
    crossing.close()
    clear()
    const callbacks: SaveCallbacks = { onSuccess: onSaved, onError: fail }

    if (note === null) {
      runMutation(createMutation, noteBody(values, validListId(listId)), callbacks, inFlight)
    } else {
      stored.save(note, callbacks, inFlight)
    }
  }

  const submit = (): void => {
    if (!canSave || pending || inFlight.current) {
      return
    }

    if (crossing.needed) {
      crossing.ask()
    } else {
      send()
    }
  }

  return {
    pending,
    saveError,
    canSubmit: canSave && !pending,
    submit,
    crossing: crossing.target,
    confirmCrossing: send,
    cancelCrossing: crossing.close,
  }
}
