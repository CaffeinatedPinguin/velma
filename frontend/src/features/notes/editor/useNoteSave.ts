import type { UseMutationResult } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteRequest, NoteResponse } from '../../../shared/api/generated/types'
import { useCreateNote, useUpdateNote } from '../api/notes.queries'
import { isNoteListId, normalizeNoteTitle } from '../model'
import type { NoteDraftValues } from '../model'

interface NoteSaveOptions {
  readonly note: NoteResponse | null
  readonly create: boolean
  readonly listId: string | null
  readonly values: NoteDraftValues
  readonly canSave: boolean
  readonly onSaved: (note: NoteResponse) => void
}

export interface NoteSaveModel {
  readonly pending: boolean
  readonly saveError: string | null
  readonly canSubmit: boolean
  readonly submit: () => void
}

interface SaveCallbacks {
  readonly onSuccess: (saved: NoteResponse) => void
  readonly onError: () => void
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
    onError: () => {
      inFlight.current = false
      callbacks.onError()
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

export function useNoteSave(options: NoteSaveOptions): NoteSaveModel {
  const { t } = useTranslation()
  const createMutation = useCreateNote()
  const updateMutation = useUpdateNote()
  const [saveError, setSaveError] = useState<string | null>(null)
  const inFlight = useRef(false)
  const { note, create, listId, values, canSave, onSaved } = options
  const pending = createMutation.isPending || updateMutation.isPending

  const submit = (): void => {
    if (!canSave || pending || inFlight.current) {
      return
    }
    setSaveError(null)
    const callbacks: SaveCallbacks = {
      onSuccess: onSaved,
      onError: () => {
        setSaveError(t('notes.editor.saveError'))
      },
    }
    if (create) {
      runMutation(createMutation, noteBody(values, validListId(listId)), callbacks, inFlight)
      return
    }
    if (note !== null) {
      runMutation(updateMutation, { id: note.id, request: noteBody(values) }, callbacks, inFlight)
    }
  }

  return {
    pending,
    saveError,
    canSubmit: canSave && !pending,
    submit,
  }
}
