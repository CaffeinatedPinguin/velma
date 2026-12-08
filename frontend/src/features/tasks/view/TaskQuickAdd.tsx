import { Button, Text, TextInput } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_CREATE_REQUEST_TITLE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { CreateTaskRequest } from '../../../shared/api/generated/types'
import styles from '../screens.module.css'
import { useQuickAdd } from '../today/useQuickAdd'
import type { TaskScreenFilter } from './taskScreenModel'

interface QuickAddFailureProps {
  readonly failed: CreateTaskRequest
  readonly onRetry: (request: CreateTaskRequest) => void
}

function QuickAddFailure({ failed, onRetry }: QuickAddFailureProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Text size="sm" c="red">
      {t('tasks.list.addError')}{' '}
      <Button
        variant="subtle"
        size="compact-sm"
        onClick={() => {
          onRetry(failed)
        }}
      >
        {t('tasks.retry')}
      </Button>
    </Text>
  )
}

interface TaskQuickAddProps {
  readonly filter: TaskScreenFilter
}

/**
 * The quick add above the card. It sends only the title and the owner, so the
 * new task has no date: a list keeps undated tasks, and the Inbox is the owner
 * of a task without a list (spec 3).
 */
export function TaskQuickAdd({ filter }: TaskQuickAddProps): ReactElement {
  const { t } = useTranslation()
  const owner = 'inbox' in filter ? {} : { listId: filter.listId }
  const placeholder =
    'inbox' in filter ? t('tasks.list.inboxQuickPlaceholder') : t('tasks.list.quickPlaceholder')
  const add = useQuickAdd(owner)
  const submit = (event: SyntheticEvent): void => {
    add.submit(event)
  }
  return (
    <>
      <form className={styles.quickAdd} onSubmit={submit}>
        <TextInput
          className={styles.quickInput}
          value={add.title}
          maxLength={TASK_CREATE_REQUEST_TITLE_MAX_LENGTH}
          aria-label={t('tasks.list.quickLabel')}
          placeholder={placeholder}
          onChange={(event) => {
            add.onChange(event.currentTarget.value)
          }}
        />
        <Button
          type="submit"
          variant="default"
          className={styles.quickSubmit}
          loading={add.pending}
          disabled={add.title.trim() === ''}
        >
          {t('tasks.today.add')}
        </Button>
      </form>
      {add.failed === undefined ? null : (
        <QuickAddFailure failed={add.failed} onRetry={add.retry} />
      )}
    </>
  )
}
