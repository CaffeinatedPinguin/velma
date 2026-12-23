import { Select } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog } from '../../../shared/ui'
import { useTaskColumns } from '../kanban/api/kanban.queries'
import { RadioRows, SheetError } from './TaskEditorSheetParts'
import type { FormSheetProps } from './TaskEditorSheetParts'
import { fieldErrorText } from './taskEditorErrors'
import type { TaskEditorValues } from './taskEditorModel'

// A task may sit in no column of its kanban list; a radio value cannot be null.
const NO_COLUMN_VALUE = ''

function applyColumn(form: UseFormReturnType<TaskEditorValues>, value: string): void {
  form.setFieldValue('kanbanColumnId', value === NO_COLUMN_VALUE ? null : value)
}

/** The columns come from the task's list, so the sheet disappears for a list without any. */
export function ColumnSheet({ form, onClose, isPhone }: FormSheetProps): ReactElement {
  const { t } = useTranslation()
  const columns = useTaskColumns(form.values.listId)
  const options = [
    { value: NO_COLUMN_VALUE, label: t('tasks.editor.columnNone') },
    ...(columns.data ?? []).map((column) => ({ value: column.id, label: column.name })),
  ]
  const value = form.values.kanbanColumnId ?? NO_COLUMN_VALUE
  const error = fieldErrorText(t, form.errors.kanbanColumnId)
  const choose = (chosen: string): void => {
    applyColumn(form, chosen)
    onClose()
  }

  if (isPhone) {
    return (
      <AppDialog title={t('tasks.editor.column')} onClose={onClose} compact>
        <SheetError message={error} />
        <RadioRows options={options} selected={value} onSelect={choose} />
      </AppDialog>
    )
  }

  return (
    <AppDialog title={t('tasks.editor.column')} onClose={onClose} compact>
      <Select
        label={t('tasks.editor.column')}
        data={options}
        value={value}
        allowDeselect={false}
        error={error}
        onChange={(chosen) => {
          if (chosen !== null) {
            applyColumn(form, chosen)
          }
        }}
      />
    </AppDialog>
  )
}
