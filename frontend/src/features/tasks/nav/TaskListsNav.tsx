import { Button, Skeleton, Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { useActiveTaskLists } from '../api/taskLists.queries'
import { TaskListNavHeading } from './TaskListNavHeading'
import { TaskListNavInbox } from './TaskListNavInbox'
import { TaskListNavItem } from './TaskListNavItem'
import { TaskListNavNew } from './TaskListNavNew'

interface TaskListsNavProps {
  readonly pathname: string
  readonly onNavigate?: (() => void) | undefined
  /** The phone sheet gives every entry the full touch target (ADR 0009). */
  readonly touch?: boolean
}

interface ListsStateProps {
  readonly pending: boolean
  readonly failed: boolean
  readonly onRetry: () => void
  readonly touch: boolean
}

function ListsState({ pending, failed, onRetry, touch }: ListsStateProps): ReactElement | null {
  const { t } = useTranslation()

  if (pending) {
    return <Skeleton height="0.75rem" width="60%" my="sm" mx="xs" />
  }

  if (!failed) {
    return null
  }

  return (
    <Stack gap="0" align="flex-start" px="xs">
      <Button
        variant="subtle"
        size="compact-sm"
        onClick={onRetry}
        {...(touch ? { style: { minHeight: TOUCH_TARGET_REM } } : {})}
      >
        {t('tasks.navRetry')}
      </Button>
    </Stack>
  )
}

// The Inbox is a fixed first entry, then the active lists in server order. A
// pending load shows a skeleton and a failed one offers a retry, without
// touching the rest of the navigation.
export function TaskListsNav({
  pathname,
  onNavigate,
  touch = false,
}: TaskListsNavProps): ReactElement {
  const { t } = useTranslation()
  const lists = useActiveTaskLists()

  return (
    <Stack gap="0" component="nav" aria-label={t('tasks.heading')}>
      <TaskListNavHeading touch={touch} onNavigate={onNavigate} />
      <TaskListNavInbox pathname={pathname} touch={touch} onNavigate={onNavigate} />
      <ListsState
        pending={lists.isPending}
        failed={lists.isError}
        touch={touch}
        onRetry={() => {
          void lists.refetch()
        }}
      />
      {(lists.data ?? []).map((list) => (
        <TaskListNavItem
          key={list.id}
          list={list}
          pathname={pathname}
          touch={touch}
          onNavigate={onNavigate}
        />
      ))}
      <TaskListNavNew touch={touch} onNavigate={onNavigate} />
    </Stack>
  )
}
