import { Title } from '@mantine/core'
import { IconArrowLeft, IconEye, IconPencil, IconPlus, IconTrash, IconX } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM, TooltipActionIcon } from '../../../shared/ui'
import { inspectorStyles as styles } from '../../../shared/ui'

const ITEM_ICON_SIZE = '1rem'
const FORM_TITLE_ORDER = 3

interface EditorHeaderProps {
  readonly title: string
  readonly isPhone: boolean
  readonly create: boolean
  /** A read-only look at a task, before "Edytuj". */
  readonly preview?: boolean | undefined
  /** The id and age of an edited task, or the note that a new one is unsaved. */
  readonly meta?: ReactNode
  readonly onClose: () => void
  readonly onDelete: () => void
}

function PhoneHeader({
  title,
  create,
  onClose,
  onDelete,
}: Omit<EditorHeaderProps, 'isPhone' | 'meta'>): ReactElement {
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
  create,
  preview,
  meta,
  onClose,
}: Omit<EditorHeaderProps, 'isPhone' | 'onDelete'>): ReactElement {
  const { t } = useTranslation()
  const editIcon = preview === true ? IconEye : IconPencil
  const KindIcon = create ? IconPlus : editIcon

  return (
    <div className={styles.header}>
      <span className={styles.headerIcon} title={title}>
        <KindIcon size={ITEM_ICON_SIZE} aria-hidden />
      </span>
      <Title order={FORM_TITLE_ORDER} className={styles.headerTitle}>
        {title}
      </Title>
      <div className={styles.headerMeta}>{meta}</div>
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
  meta,
  onClose,
  onDelete,
}: EditorHeaderProps): ReactElement {
  if (isPhone) {
    return <PhoneHeader title={title} create={create} onClose={onClose} onDelete={onDelete} />
  }

  return <DesktopHeader title={title} create={create} meta={meta} onClose={onClose} />
}
