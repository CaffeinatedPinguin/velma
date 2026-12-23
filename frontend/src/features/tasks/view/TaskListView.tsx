import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, MOBILE_QUERY } from '../../../shared/ui'
import { useTaskList } from '../api/taskLists.queries'
import { KanbanBoard } from '../kanban/KanbanBoard'
import { ListViewMode } from './listViewMode'
import { TaskScreen } from './TaskScreen'

export { ListViewMode }

interface TaskListViewProps {
  readonly listId: string
  readonly timeZone: string
  readonly view: ListViewMode
  readonly onViewChange: (view: ListViewMode) => void
}

/**
 * The list screen (mockup variant B): the title, the List/Kanban switch from the
 * route search param and the selected view. The Inbox does not use this screen,
 * so it has no switch.
 */
export function TaskListView({
  listId,
  timeZone,
  view,
  onViewChange,
}: TaskListViewProps): ReactElement {
  const { t } = useTranslation()
  const list = useTaskList(listId)
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const title = list.data?.name ?? ''
  const control = (
    <ChoiceSegmentedControl
      label={t('tasks.kanban.viewLabel')}
      value={view}
      options={[
        { value: ListViewMode.LIST, label: t('tasks.kanban.view.list') },
        { value: ListViewMode.KANBAN, label: t('tasks.kanban.view.kanban') },
      ]}
      fullWidth={isPhone}
      onChange={onViewChange}
    />
  )

  if (view === ListViewMode.KANBAN) {
    return <KanbanBoard listId={listId} timeZone={timeZone} title={title} headerAction={control} />
  }

  return <TaskScreen title={title} filter={{ listId }} timeZone={timeZone} headerAction={control} />
}
