export const TaskRowState = {
  OPEN: 'open',
  COMPLETED: 'completed',
  SKIPPED: 'skipped',
} as const

export type TaskRowState = (typeof TaskRowState)[keyof typeof TaskRowState]

/** The accessible label of the completion box for each row state. */
export const TASK_ROW_LABEL_KEY: Readonly<Record<TaskRowState, string>> = {
  [TaskRowState.OPEN]: 'tasks.row.complete',
  [TaskRowState.COMPLETED]: 'tasks.row.reopen',
  [TaskRowState.SKIPPED]: 'tasks.row.reopenSkipped',
}
