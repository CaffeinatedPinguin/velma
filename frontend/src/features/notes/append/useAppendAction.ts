import { useTranslation } from 'react-i18next'
import { NOTE_APPEND_REQUEST_CONTENT_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { NoteAppendResponse, NoteResponse } from '../../../shared/api/generated/types'
import { useAppendNote } from '../api/notes.queries'
import { appendTooLong } from '../model'
import { useAppendDraft } from './useAppendDraft'

interface AppendActionOptions {
  readonly note: NoteResponse
  readonly onAppended: (result: NoteAppendResponse, fragment: string) => void
}

export interface AppendAction {
  readonly text: string
  readonly setText: (value: string) => void
  readonly blank: boolean
  readonly tooLong: boolean
  readonly errorText: string | null
  readonly failed: boolean
  readonly pending: boolean
  readonly submit: () => void
}

export function useAppendAction(options: AppendActionOptions): AppendAction {
  const { t } = useTranslation()
  const draft = useAppendDraft()
  const append = useAppendNote()
  const blank = draft.text.trim() === ''
  const tooLong = !blank && appendTooLong(options.note, draft.text)
  const errorText = tooLong
    ? t('notes.append.tooLong', { max: NOTE_APPEND_REQUEST_CONTENT_MAX_LENGTH })
    : null
  const submit = (): void => {
    if (blank || tooLong || append.isPending) {
      return
    }
    append.mutate(
      { id: options.note.id, content: draft.text, requestId: draft.requestId },
      {
        onSuccess: (result) => {
          options.onAppended(result, draft.text)
          draft.reset()
        },
      },
    )
  }
  return {
    text: draft.text,
    setText: (value) => {
      if (!append.isPending) {
        draft.setText(value)
      }
    },
    blank,
    tooLong,
    errorText,
    failed: append.isError,
    pending: append.isPending,
    submit,
  }
}
