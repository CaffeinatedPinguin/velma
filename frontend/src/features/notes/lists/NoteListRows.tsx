import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import type { NoteListRowActions } from './model'
import styles from './lists.module.css'
import { NoteListRow } from './NoteListRow'
import { useNoteListDrag } from './useNoteListDrag'

export function NoteListInboxRow({ isPhone }: { readonly isPhone: boolean }): ReactElement {
  const { t } = useTranslation()

  return (
    <li className={styles.row} data-phone={isPhone || undefined} data-fixed>
      <span className={styles.name}>{t('notes.nav.inbox')}</span>
      <span className={styles.meta}>{t('notes.lists.defaultList')}</span>
    </li>
  )
}

interface NoteListRowsProps {
  readonly lists: readonly NoteListResponse[]
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly movePending: boolean
  readonly actions: NoteListRowActions
  readonly onDrop: (activeId: string, overId: string) => void
}

function ActiveRows(props: Omit<NoteListRowsProps, 'onDrop'>): ReactElement {
  const { t } = useTranslation()

  if (props.lists.length === 0) {
    return (
      <li>
        <p className={styles.empty}>{t('notes.lists.empty')}</p>
      </li>
    )
  }

  return (
    <>
      {props.lists.map((list, index) => (
        <NoteListRow
          key={list.id}
          list={list}
          isFirst={index === 0 || props.lists[index - 1]?.encrypted !== list.encrypted}
          isLast={
            index === props.lists.length - 1 || props.lists[index + 1]?.encrypted !== list.encrypted
          }
          isPhone={props.isPhone}
          precisePointer={props.precisePointer}
          movePending={props.movePending}
          actions={props.actions}
        />
      ))}
    </>
  )
}

export function NoteListRows({
  lists,
  isPhone,
  precisePointer,
  movePending,
  actions,
  onDrop,
}: NoteListRowsProps): ReactElement {
  const drag = useNoteListDrag(lists, precisePointer, onDrop)

  return (
    <DndContext
      sensors={drag.sensors}
      collisionDetection={closestCenter}
      onDragEnd={drag.onDragEnd}
      accessibility={{
        announcements: drag.announcements,
        screenReaderInstructions: drag.instructions,
      }}
    >
      <SortableContext items={lists.map((list) => list.id)} strategy={verticalListSortingStrategy}>
        <ul className={styles.list}>
          <NoteListInboxRow isPhone={isPhone} />
          <ActiveRows
            lists={lists}
            isPhone={isPhone}
            precisePointer={precisePointer}
            movePending={movePending}
            actions={actions}
          />
        </ul>
      </SortableContext>
    </DndContext>
  )
}
