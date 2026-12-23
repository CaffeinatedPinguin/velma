import { Title } from '@mantine/core'
import { IconArrowLeft, IconEye, IconPencil, IconPlus, IconX } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { inspectorStyles, TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import { NoteMenu } from '../components/NoteMenu'
import type { NoteActions } from '../components/noteActions'
import { useNoteMenuItems } from '../components/noteMenuItems'
import { formatNoteDate } from '../format'
import { noteTitleText } from '../model'
import styles from '../notes.module.css'

const ICON_SIZE = '1rem'
const TITLE_ORDER = 3

interface HeaderMenuProps {
  readonly note: NoteResponse
  readonly actions: NoteActions
}

function HeaderMenu({ note, actions }: HeaderMenuProps): ReactElement {
  const { t } = useTranslation()
  const items = useNoteMenuItems(note, actions)
  const title = noteTitleText(note, t('notes.list.noTitle'))

  return <NoteMenu label={t('notes.actions.menuLabel', { title })} items={items} />
}

interface HeaderProps {
  readonly preview?: boolean | undefined
  readonly title: string
  readonly note: NoteResponse | null
  readonly actions: NoteActions | undefined
  readonly onClose: () => void
}

function menuOf(note: NoteResponse | null, actions: NoteActions | undefined): ReactElement | null {
  return note === null || actions === undefined ? null : (
    <HeaderMenu note={note} actions={actions} />
  )
}

export function PhoneHeader({ title, note, actions, onClose }: HeaderProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={inspectorStyles.phoneHeader}>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={t('notes.editor.close')}
        onClick={onClose}
      >
        <IconArrowLeft size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
      <span className={inspectorStyles.phoneTitle}>{title}</span>
      {menuOf(note, actions) ?? <span />}
    </div>
  )
}

function HeaderMeta({ note }: { readonly note: NoteResponse }): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <span className={inspectorStyles.meta}>
      {t('notes.detail.updated', { date: formatNoteDate(note.updatedAt, i18n.language) })}
      {note.archived ? <span className={styles.tag}>{t('notes.detail.archivedBadge')}</span> : null}
    </span>
  )
}

export function DesktopHeader(props: HeaderProps): ReactElement {
  const { title, note, actions, preview, onClose } = props
  const { t } = useTranslation()
  const editIcon = preview === true ? IconEye : IconPencil
  const KindIcon = note === null ? IconPlus : editIcon

  return (
    <div className={inspectorStyles.header}>
      <span className={inspectorStyles.headerIcon} title={title}>
        <KindIcon size={ICON_SIZE} aria-hidden />
      </span>
      <Title order={TITLE_ORDER} className={inspectorStyles.headerTitle}>
        {title}
      </Title>
      <div className={inspectorStyles.headerMeta}>
        {note === null ? null : <HeaderMeta note={note} />}
      </div>
      {menuOf(note, actions)}
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        label={t('notes.editor.close')}
        onClick={onClose}
      >
        <IconX size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}
