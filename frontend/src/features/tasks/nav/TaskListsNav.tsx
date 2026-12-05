import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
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

// The Inbox is a fixed first entry, then the active lists in server order. A
// failed or pending list load leaves the rest of the navigation alone.
export function TaskListsNav({
  pathname,
  onNavigate,
  touch = false,
}: TaskListsNavProps): ReactElement {
  const { t } = useTranslation()
  const lists = useActiveTaskLists()

  return (
    <Stack gap="xs" component="nav" aria-label={t('tasks.heading')}>
      <TaskListNavHeading touch={touch} onNavigate={onNavigate} />
      <TaskListNavInbox pathname={pathname} touch={touch} onNavigate={onNavigate} />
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
