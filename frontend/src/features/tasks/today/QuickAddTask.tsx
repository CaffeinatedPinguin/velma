import { Button, Text, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_CREATE_REQUEST_TITLE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { CreateTaskRequest } from '../../../shared/api/generated/types'
import styles from '../screens.module.css'
import { useQuickAdd } from './useQuickAdd'

interface QuickAddErrorProps {
  readonly variables: CreateTaskRequest
  readonly onRetry: (request: CreateTaskRequest) => void
}

function QuickAddError({ variables, onRetry }: QuickAddErrorProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Text size="sm" c="red">
      {t('tasks.today.addError')}{' '}
      <Button
        variant="subtle"
        size="compact-sm"
        onClick={() => {
          onRetry(variables)
        }}
      >
        {t('tasks.retry')}
      </Button>
    </Text>
  )
}

interface QuickAddTaskProps {
  readonly today: string
}

/**
 * The quick add of the mockup: a title field and "Dodaj". The new task is a
 * whole day in the effective zone (the server stores the person's zone) and
 * goes to the Inbox because the request carries no list.
 */
export function QuickAddTask({ today }: QuickAddTaskProps): ReactElement {
  const { t } = useTranslation()
  const add = useQuickAdd({ startDate: today })
  return (
    <>
      <form className={styles.quickAdd} onSubmit={add.submit}>
        <TextInput
          className={styles.quickInput}
          value={add.title}
          maxLength={TASK_CREATE_REQUEST_TITLE_MAX_LENGTH}
          aria-label={t('tasks.today.quickLabel')}
          placeholder={t('tasks.today.quickPlaceholder')}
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
        <QuickAddError variables={add.failed} onRetry={add.retry} />
      )}
    </>
  )
}
