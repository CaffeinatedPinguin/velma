import { Alert, Button, Stack, Text } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '../features/auth'
import { TodayScreen, isTaskId, taskQueryOptions } from '../features/tasks'
import { isNotFoundException } from '../shared/api'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

// The addressed task opens the same Today screen and the same editor host the
// list rows use; opening a row from that screen still shows the overlay editor.
export const taskDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.TASK_DETAIL,
  component: TaskDetailPage,
})

function TaskNotFound(): ReactElement {
  const { t } = useTranslation()
  const navigate = taskDetailRoute.useNavigate()

  return (
    <Alert color="orange" title={t('tasks.taskRoute.notFoundTitle')}>
      <Stack gap="sm">
        <Text size="sm">{t('tasks.taskRoute.notFoundText')}</Text>
        <Button
          variant="default"
          onClick={() => {
            void navigate({ to: RoutePath.TODAY })
          }}
        >
          {t('tasks.taskRoute.goToToday')}
        </Button>
      </Stack>
    </Alert>
  )
}

interface TaskLoadFailedProps {
  readonly onRetry: () => void
}

function TaskLoadFailed({ onRetry }: TaskLoadFailedProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('tasks.taskRoute.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('tasks.retry')}
      </Button>
    </Alert>
  )
}

function TaskDetailPage(): ReactElement | null {
  const { taskId } = taskDetailRoute.useParams()
  const valid = isTaskId(taskId)
  const task = useQuery({ ...taskQueryOptions(taskId), enabled: valid })
  const me = useMe()
  const navigate = taskDetailRoute.useNavigate()
  const close = (): void => {
    void navigate({ to: RoutePath.TODAY })
  }

  if (!valid) {
    return <TaskNotFound />
  }

  if (task.isError) {
    return isNotFoundException(task.error) ? (
      <TaskNotFound />
    ) : (
      <TaskLoadFailed
        onRetry={() => {
          void task.refetch()
        }}
      />
    )
  }

  if (task.data === undefined || me.data === undefined) {
    return null
  }

  return <TodayScreen timeZone={me.data.timeZone} initialTask={task.data} onClosed={close} />
}
