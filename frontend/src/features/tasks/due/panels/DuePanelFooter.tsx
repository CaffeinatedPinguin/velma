import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../../shared/ui'
import styles from '../../due.module.css'

interface DuePanelFooterProps {
  readonly onCancel: () => void
  readonly onApply: () => void
}

export function DuePanelFooter({ onCancel, onApply }: DuePanelFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.panelFooter}>
      <Button variant="default" onClick={onCancel} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('common.cancel')}
      </Button>
      <Button onClick={onApply} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('tasks.due.done')}
      </Button>
    </div>
  )
}
