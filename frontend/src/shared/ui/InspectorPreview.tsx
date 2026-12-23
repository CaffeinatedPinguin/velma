import { Button } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import inspectorStyles from './inspector.module.css'

interface PreviewFooterProps {
  readonly deleteLabel: string
  readonly onDelete: () => void
  /** Actions of the module that change nothing by themselves, before "Zamknij". */
  readonly extra?: ReactNode
  readonly onClose: () => void
  /** Missing for a thing that cannot be edited, such as an archived note. */
  readonly onEdit?: (() => void) | undefined
}

/** The footer of a read-only preview; the phone deletes from its header. */
export function PreviewFooter({
  deleteLabel,
  onDelete,
  extra,
  onClose,
  onEdit,
}: PreviewFooterProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={inspectorStyles.footer}>
      <Button variant="subtle" color="red" visibleFrom="sm" onClick={onDelete}>
        {deleteLabel}
      </Button>
      <div className={inspectorStyles.footerActions}>
        {extra}
        <Button variant="default" onClick={onClose}>
          {t('common.close')}
        </Button>
        {onEdit === undefined ? null : <Button onClick={onEdit}>{t('common.edit')}</Button>}
      </div>
    </div>
  )
}
