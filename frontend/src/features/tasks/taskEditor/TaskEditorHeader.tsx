import { Title } from '@mantine/core'
import { IconArrowLeft, IconTrash, IconX } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM, TooltipActionIcon } from '../../../shared/ui'
import styles from './taskEditor.module.css'

const ITEM_ICON_SIZE = '1rem'
const FORM_TITLE_ORDER = 3

interface EditorHeaderProps {
  readonly title: string
  readonly isPhone: boolean
  readonly create: boolean
  readonly onClose: () => void
  readonly onDelete: () => void
}

function PhoneHeader({
  title,
  create,
  onClose,
  onDelete,
}: Omit<EditorHeaderProps, 'isPhone'>): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.phoneHeader}>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={t('tasks.editor.back')}
        onClick={onClose}
      >
        <IconArrowLeft size={ITEM_ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
      <span className={styles.phoneTitle}>{title}</span>
      {create ? (
        <span />
      ) : (
        <TooltipActionIcon
          variant="subtle"
          color="red"
          size={TOUCH_TARGET_REM}
          label={t('tasks.editor.delete')}
          onClick={onDelete}
        >
          <IconTrash size={ITEM_ICON_SIZE} aria-hidden />
        </TooltipActionIcon>
      )}
    </div>
  )
}

function DesktopHeader({
  title,
  onClose,
}: Omit<EditorHeaderProps, 'isPhone' | 'onDelete' | 'create'>): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.header}>
      <Title order={FORM_TITLE_ORDER} className={styles.headerTitle}>
        {title}
      </Title>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        label={t('tasks.editor.close')}
        onClick={onClose}
      >
        <IconX size={ITEM_ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}

/** The desktop inspector header or the phone back bar; create mode has no delete. */
export function EditorHeader({
  title,
  isPhone,
  create,
  onClose,
  onDelete,
}: EditorHeaderProps): ReactElement {
  if (isPhone) {
    return <PhoneHeader title={title} create={create} onClose={onClose} onDelete={onDelete} />
  }
  return <DesktopHeader title={title} onClose={onClose} />
}
