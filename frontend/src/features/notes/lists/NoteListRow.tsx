import { IconLock } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListRowProps } from './model'
import styles from './lists.module.css'
import { NoteListDragHandle } from './NoteListDragHandle'
import { NoteListMenu } from './NoteListMenu'
import { useNoteListSortable } from './useNoteListSortable'

interface NoteListRowComponentProps extends NoteListRowProps {
  readonly precisePointer: boolean
}

function RowName({ list }: { readonly list: NoteListRowProps['list'] }): ReactElement {
  return (
    <span className={styles.name}>
      {list.encrypted ? <IconLock className={styles.lockMark} size="0.875rem" aria-hidden /> : null}
      {list.name}
    </span>
  )
}

function RowMenu(props: NoteListRowProps): ReactElement {
  return (
    <NoteListMenu
      list={props.list}
      isFirst={props.isFirst}
      isLast={props.isLast}
      isPhone={props.isPhone}
      movePending={props.movePending}
      actions={props.actions}
    />
  )
}

function DesktopRow(props: NoteListRowProps): ReactElement {
  const { t } = useTranslation()
  const { rowRef, activatorRef, activatorAttributes, activatorListeners, style, dragging } =
    useNoteListSortable(props.list.id, props.movePending)

  return (
    <li
      ref={rowRef}
      className={styles.row}
      data-phone={props.isPhone || undefined}
      data-dragging={dragging || undefined}
      style={style}
    >
      <NoteListDragHandle
        label={t('notes.lists.dragHandle', { name: props.list.name })}
        activatorRef={activatorRef}
        attributes={activatorAttributes}
        listeners={activatorListeners}
        disabled={props.movePending}
        dragging={dragging}
      />
      <RowName list={props.list} />
      <RowMenu {...props} />
    </li>
  )
}

function TouchRow(props: NoteListRowProps): ReactElement {
  const { rowRef, activatorRef, activatorAttributes, activatorListeners, style, dragging } =
    useNoteListSortable(props.list.id, props.movePending)

  return (
    <li
      ref={rowRef}
      className={styles.row}
      data-phone={props.isPhone || undefined}
      data-dragging={dragging || undefined}
      style={style}
    >
      <div
        ref={activatorRef}
        className={styles.rowBody}
        {...activatorAttributes}
        {...activatorListeners}
      >
        <RowName list={props.list} />
      </div>
      <RowMenu {...props} />
    </li>
  )
}

export function NoteListRow({ precisePointer, ...row }: NoteListRowComponentProps): ReactElement {
  return precisePointer ? <DesktopRow {...row} /> : <TouchRow {...row} />
}
