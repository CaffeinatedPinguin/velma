import { Title } from '@mantine/core'
import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

// The virtual Inbox has no API row; its view only carries the title for now.
function InboxPage(): ReactElement {
  const { t } = useTranslation()
  return <Title order={1}>{t('tasks.inbox')}</Title>
}

export const listsInboxRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.LISTS_INBOX,
  component: InboxPage,
})
