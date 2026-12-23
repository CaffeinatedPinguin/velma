import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SearchLink } from '../../../shared/ui'
import { MOBILE_QUERY } from '../model'

interface TaskSearchLinkProps {
  readonly listId?: string | undefined
}

/** The phone search of the tasks module; a list page starts in its own list. */
export function TaskSearchLink({ listId }: TaskSearchLinkProps): ReactElement | null {
  const { t } = useTranslation()
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })

  if (!phone) {
    return null
  }

  return (
    <SearchLink
      label={t('tasks.search.open')}
      search={listId === undefined ? { module: 'tasks' } : { taskListId: listId }}
    />
  )
}
