import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './occurrences.module.css'

interface FormFooterProps {
  readonly saveLabel: string
  readonly pending: boolean
  /** A clean draft has nothing to save. */
  readonly disabled: boolean
  readonly onCancel: () => void
}

/** "Anuluj" and the save button at the end of a panel form. */
export function FormFooter({
  saveLabel,
  pending,
  disabled,
  onCancel,
}: FormFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.footerActions}>
      <Button variant="default" onClick={onCancel}>
        {t('common.cancel')}
      </Button>
      <Button type="submit" loading={pending} disabled={disabled || pending}>
        {saveLabel}
      </Button>
    </div>
  )
}
