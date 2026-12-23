import { Button, Group, TextInput } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { KanbanColumnResponse } from '../../../shared/api/generated/types'
import { useCreateTask } from '../api/tasks.queries'
import styles from './kanban.module.css'

interface KanbanAddTaskProps {
  readonly listId: string
  readonly column: KanbanColumnResponse
}

interface AddTaskFormModel {
  readonly title: string
  readonly error: string | null
  readonly pending: boolean
  readonly setTitle: (value: string) => void
  readonly submit: (event: SyntheticEvent) => void
}

function useAddTaskForm(
  listId: string,
  column: KanbanColumnResponse,
  onDone: () => void,
): AddTaskFormModel {
  const { t } = useTranslation()
  const create = useCreateTask()
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    const trimmed = title.trim()

    if (trimmed === '') {
      setError(t('tasks.kanban.taskTitleRequired'))

      return
    }

    setError(null)
    create.mutate(
      { title: trimmed, listId, kanbanColumnId: column.id },
      {
        onSuccess: () => {
          setTitle('')
          onDone()
        },
        onError: () => {
          setError(t('tasks.kanban.addTaskError'))
        },
      },
    )
  }

  return { title, error, pending: create.isPending, setTitle, submit }
}

interface AddTaskFooterProps {
  readonly pending: boolean
  readonly onCancel: () => void
}

function AddTaskFooter({ pending, onCancel }: AddTaskFooterProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Group gap="xs" justify="flex-end">
      <Button type="button" variant="subtle" size="compact-sm" onClick={onCancel}>
        {t('common.cancel')}
      </Button>
      <Button type="submit" size="compact-sm" loading={pending}>
        {t('tasks.kanban.add')}
      </Button>
    </Group>
  )
}

/**
 * The "+ Dodaj zadanie" placeholder of the mockup: a button that reveals the
 * title field only after a click, so every column does not carry an empty input.
 */
export function KanbanAddTask({ listId, column }: KanbanAddTaskProps): ReactElement {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const close = (): void => {
    setOpen(false)
  }
  const form = useAddTaskForm(listId, column, close)

  if (!open) {
    return (
      <Button
        variant="default"
        className={styles.addButton}
        justify="flex-start"
        onClick={() => {
          setOpen(true)
        }}
      >
        {t('tasks.kanban.addTask')}
      </Button>
    )
  }

  return (
    <form className={styles.addForm} onSubmit={form.submit}>
      <TextInput
        value={form.title}
        onChange={(event) => {
          form.setTitle(event.currentTarget.value)
        }}
        aria-label={t('tasks.kanban.addTaskLabel', { name: column.name })}
        placeholder={t('tasks.kanban.addTaskPlaceholder')}
        autoComplete="off"
        autoFocus
        error={form.error ?? undefined}
      />
      <AddTaskFooter pending={form.pending} onCancel={close} />
    </form>
  )
}
