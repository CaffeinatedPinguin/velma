import { HeaderSlot } from '../../../shared/ui'
import { Alert, Button, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../tasks.module.css'

interface TaskListsHeaderProps {
  readonly notice: string | null
  readonly onCreate: () => void
}

export function TaskListsHeader({ notice, onCreate }: TaskListsHeaderProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <div className={`app-page-header ${styles.header ?? ''}`}>
        <Title order={1}>{t('tasks.heading')}</Title>
        <Button onClick={onCreate}>{t('tasks.newList')}</Button>
        <HeaderSlot />
      </div>
      {notice === null ? null : <Alert color="red">{notice}</Alert>}
    </>
  )
}
