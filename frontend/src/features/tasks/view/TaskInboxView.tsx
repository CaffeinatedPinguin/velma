import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskScreen } from './TaskScreen'

interface TaskInboxViewProps {
  readonly timeZone: string
}

/** The virtual Inbox: the same screen with the `inbox` filter instead of a list id. */
export function TaskInboxView({ timeZone }: TaskInboxViewProps): ReactElement {
  const { t } = useTranslation()

  return <TaskScreen title={t('tasks.inbox')} filter={{ inbox: true }} timeZone={timeZone} />
}
