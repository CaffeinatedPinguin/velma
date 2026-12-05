import type { ReactElement } from 'react'
import { TaskListDeleteDialog } from '../delete/TaskListDeleteDialog'
import { TaskListEditor } from '../editor/TaskListEditor'
import { NEW_TASK_LIST } from './useTaskListDialogs'
import type { TaskListsScreenModel } from './useTaskListsScreen'

interface TaskListsDialogsProps {
  readonly model: TaskListsScreenModel
}

export function TaskListsDialogs({ model }: TaskListsDialogsProps): ReactElement {
  const editingList =
    model.editing === null || model.editing === NEW_TASK_LIST ? null : model.editing

  return (
    <>
      {model.editing === null ? null : (
        <TaskListEditor
          key={model.editing === NEW_TASK_LIST ? NEW_TASK_LIST : model.editing.id}
          list={editingList}
          onClose={model.closeEditor}
          onMissing={model.handleMissing}
        />
      )}
      {model.deleting === null ? null : (
        <TaskListDeleteDialog
          key={model.deleting.id}
          list={model.deleting}
          onClose={model.closeDelete}
          onDeleted={model.closeDelete}
          onMissing={model.handleMissing}
        />
      )}
    </>
  )
}
