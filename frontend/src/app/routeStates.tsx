import { Alert, Anchor, Button, Skeleton, Stack, Text, Title } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { Link, useRouter } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../shared/routing/paths'

const SKELETON_WIDTHS = ['62%', '48%', '71%', '39%'] as const

/** The loading state of a route: a title line and rows, never an empty page (ui-ux 5). */
export function RoutePending(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="md" p="md" aria-busy="true" role="status" aria-label={t('common.loading')}>
      <Skeleton height="1.75rem" width="12rem" />
      {SKELETON_WIDTHS.map((width) => (
        <Skeleton key={width} height="1rem" width={width} />
      ))}
    </Stack>
  )
}

/** A failed route load; the API error text stays out of the screen. */
export function RouteError(): ReactElement {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <Stack p="md" align="flex-start">
      <Alert
        color="red"
        icon={
          <span title={t('shell.state.errorTitle')}>
            <IconAlertCircle aria-hidden />
          </span>
        }
        title={t('shell.state.errorTitle')}
      >
        <Stack gap="sm" align="flex-start">
          <Text size="sm">{t('shell.state.errorText')}</Text>
          <Button
            variant="default"
            onClick={() => {
              void router.invalidate()
            }}
          >
            {t('common.tryAgain')}
          </Button>
        </Stack>
      </Alert>
    </Stack>
  )
}

/** An unknown address, or a record that is missing or not the person's (ADR 0005). */
export function RouteNotFound(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack p="md" gap="sm" align="flex-start">
      <Title order={1}>{t('shell.state.notFoundTitle')}</Title>
      <Text c="dimmed">{t('shell.state.notFoundText')}</Text>
      <Anchor component={Link} to={RoutePath.TODAY}>
        {t('shell.state.backToToday')}
      </Anchor>
    </Stack>
  )
}
