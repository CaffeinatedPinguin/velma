import { useMediaQuery } from '@mantine/hooks'
import { useState } from 'react'
import { MOBILE_QUERY, PRECISE_POINTER_QUERY } from '../model'

export interface TaskListsScreenFlags {
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly archivedOpened: boolean
  readonly toggleArchived: () => void
}

/** The presentation switches and the archived section state of the lists page. */
export function useTaskListsScreenFlags(): TaskListsScreenFlags {
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const precisePointer = useMediaQuery(PRECISE_POINTER_QUERY, false, {
    getInitialValueInEffect: false,
  })
  const [archivedOpened, setArchivedOpened] = useState(false)

  return {
    isPhone,
    precisePointer,
    archivedOpened,
    toggleArchived: () => {
      setArchivedOpened((current) => !current)
    },
  }
}
