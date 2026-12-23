import { useTranslation } from 'react-i18next'
import { NOTE_APPEND_REQUEST_CONTENT_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { NoteAppendResponse, NoteResponse } from '../../../shared/api/generated/types'
import { useAppendNote } from '../api/notes.queries'
import { appendTooLong } from '../model'
import { useAppendDraft } from './useAppendDraft'
import type { AppendDraft } from './useAppendDraft'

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
  /** Appends a text that did not come from the field, such as the clipboard. */
  readonly submitText: (content: string) => void
}

/** Sends one fragment unless it is blank, too long or another one is on its way. */
function useAppendSender({ note, onAppended }: AppendActionOptions, draft: AppendDraft) {
  const append = useAppendNote()
  const send = (content: string, requestId: string): void => {
    if (content.trim() === '' || appendTooLong(note, content) || append.isPending) {
      return
    }

    append.mutate(
      { id: note.id, content, requestId },
      {
        onSuccess: (result) => {
          onAppended(result, content)
          draft.reset()
        },
      },
    )
  }

  return { send, pending: append.isPending, failed: append.isError }
}

export function useAppendAction(options: AppendActionOptions): AppendAction {
  const { t } = useTranslation()
  const draft = useAppendDraft()
  const { send, pending, failed } = useAppendSender(options, draft)
  const blank = draft.text.trim() === ''
  const tooLong = !blank && appendTooLong(options.note, draft.text)
  const errorText = tooLong
    ? t('notes.append.tooLong', { max: NOTE_APPEND_REQUEST_CONTENT_MAX_LENGTH })
    : null

  return {
    text: draft.text,
    setText: (value) => {
      if (!pending) {
        draft.setText(value)
      }
    },
    blank,
    tooLong,
    errorText,
    failed,
    pending,
    submit: () => {
      send(draft.text, draft.requestId)
    },
    submitText: (content) => {
      if (!pending) {
        send(content, draft.load(content))
      }
    },
  }
}
