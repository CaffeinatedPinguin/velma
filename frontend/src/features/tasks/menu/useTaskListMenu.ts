import { useState } from 'react'

export interface TaskListMenuModel {
  readonly opened: boolean
  readonly open: () => void
  readonly close: () => void
}

// The phone menu is a bottom sheet, so its visibility is not Mantine's Menu
// state; the draft-free component owns only this presentation flag.
export function useTaskListMenu(): TaskListMenuModel {
  const [opened, setOpened] = useState(false)

  return {
    opened,
    open: () => {
      setOpened(true)
    },
    close: () => {
      setOpened(false)
    },
  }
}
