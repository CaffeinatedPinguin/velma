import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskRowMenu } from '../view/TaskRowMenu'

interface TaskDeleteMenuProps {
  readonly task: TaskResponse
  readonly onDelete: (task: TaskResponse) => void
}

/** The "⋯" of a day view row: its tasks have no order or archive entries. */
export function TaskDeleteMenu({ task, onDelete }: TaskDeleteMenuProps): ReactElement {
  const { t } = useTranslation()

  return (
    <TaskRowMenu
      label={t('tasks.row.menu', { title: task.title })}
      items={[
        {
          key: 'delete',
          label: t('tasks.row.delete'),
          disabled: false,
          danger: true,
          onSelect: () => {
            onDelete(task)
          },
        },
      ]}
    />
  )
}
