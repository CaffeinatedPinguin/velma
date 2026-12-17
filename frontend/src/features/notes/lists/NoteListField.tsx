import { Select } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { useNoteLists } from '../api/notes.queries'
import { sortNoteLists } from '../model'
import type { NoteEditorModel } from '../editor/useNoteEditor'

const INBOX_VALUE = ''

interface NoteListSelectProps {
  readonly listId: string | null
  readonly disabled: boolean
  readonly onChange: (listId: string | null) => void
}

interface ListOption {
  readonly value: string
  readonly label: string
}

function optionsOf(lists: readonly NoteListResponse[], inboxLabel: string): ListOption[] {
  return [
    { value: INBOX_VALUE, label: inboxLabel },
    ...sortNoteLists(lists).map((list) => ({ value: list.id, label: list.name })),
  ]
}

export function NoteListSelect({ listId, disabled, onChange }: NoteListSelectProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  return (
    <Select
      label={t('notes.editor.listLabel')}
      data={optionsOf(lists.data ?? [], t('notes.detail.inboxName'))}
      value={listId ?? INBOX_VALUE}
      allowDeselect={false}
      disabled={disabled}
      comboboxProps={{ withinPortal: false }}
      onChange={(chosen) => {
        if (chosen !== null) {
          onChange(chosen === INBOX_VALUE ? null : chosen)
        }
      }}
    />
  )
}

export function NoteListField({ model }: { readonly model: NoteEditorModel }): ReactElement {
  return (
    <NoteListSelect listId={model.listId} disabled={model.pending} onChange={model.setListId} />
  )
}
