import { Alert, Stack } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KANBAN_COLUMN_REQUEST_NAME_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { KanbanColumnResponse } from '../../../shared/api/generated/types'
import { AppDialog, InlineNameForm } from '../../../shared/ui'
import { useCreateKanbanColumn, useRenameKanbanColumn } from './api/kanban.queries'

interface KanbanColumnDialogProps {
  readonly listId: string
  readonly column: KanbanColumnResponse | undefined
  readonly onClose: () => void
}

interface ColumnFormProps {
  readonly initialName: string
  readonly editing: boolean
  readonly pending: boolean
  readonly onSave: (name: string) => Promise<void>
}

interface ColumnFormModel {
  readonly name: string
  readonly error: string | null
  readonly saveError: boolean
  readonly setName: (value: string) => void
  readonly submit: (event: SyntheticEvent) => void
}

function useColumnForm(
  initialName: string,
  onSave: (name: string) => Promise<void>,
): ColumnFormModel {
  const { t } = useTranslation()
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState(false)

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    const trimmed = name.trim()
    const length = Array.from(trimmed).length

    if (length === 0) {
      setError(t('tasks.kanban.columnNameRequired'))

      return
    }

    if (length > KANBAN_COLUMN_REQUEST_NAME_MAX_LENGTH) {
      setError(t('tasks.kanban.columnNameTooLong', { max: KANBAN_COLUMN_REQUEST_NAME_MAX_LENGTH }))

      return
    }

    setError(null)
    setSaveError(false)
    void onSave(trimmed).catch(() => {
      setSaveError(true)
    })
  }

  return { name, error, saveError, setName, submit }
}

/** One draft for adding and renaming; the server trims edges the same way. */
function ColumnForm({ initialName, editing, pending, onSave }: ColumnFormProps): ReactElement {
  const { t } = useTranslation()
  const form = useColumnForm(initialName, onSave)

  return (
    <Stack gap="sm">
      {form.saveError ? <Alert color="red">{t('tasks.kanban.columnSaveError')}</Alert> : null}
      <InlineNameForm
        label={t('tasks.kanban.columnNameLabel', { max: KANBAN_COLUMN_REQUEST_NAME_MAX_LENGTH })}
        placeholder={t('tasks.kanban.columnNamePlaceholder')}
        value={form.name}
        maxLength={KANBAN_COLUMN_REQUEST_NAME_MAX_LENGTH}
        error={form.error ?? undefined}
        action={{ label: editing ? t('tasks.save') : t('tasks.create'), loading: pending }}
        onChange={form.setName}
        onSubmit={form.submit}
      />
    </Stack>
  )
}

/** One dialog for the add and the rename action; the server trims the name. */
export function KanbanColumnDialog({
  listId,
  column,
  onClose,
}: KanbanColumnDialogProps): ReactElement {
  const { t } = useTranslation()
  const create = useCreateKanbanColumn(listId)
  const rename = useRenameKanbanColumn(listId)
  const editing = column !== undefined
  const title = editing
    ? t('tasks.kanban.renameColumnTitle', { name: column.name })
    : t('tasks.kanban.addColumnTitle')

  const save = async (name: string): Promise<void> => {
    const request = { name }

    if (column === undefined) {
      await create.mutateAsync(request)
    } else {
      await rename.mutateAsync({ columnId: column.id, request })
    }

    onClose()
  }

  return (
    <AppDialog title={title} onClose={onClose} compact>
      <ColumnForm
        initialName={column?.name ?? ''}
        editing={editing}
        pending={create.isPending || rename.isPending}
        onSave={save}
      />
    </AppDialog>
  )
}
