import { Alert, Skeleton, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { NoteListResponse, NoteResponse } from '../../../shared/api/generated/types'
import { AppDialog } from '../../../shared/ui'
import { useNoteLists } from '../api/notes.queries'
import { sortNoteLists } from '../model'
import styles from './lists.module.css'
import { useMoveNote } from './noteLists.queries'

interface MoveTarget {
  readonly id: string | null
  readonly name: string
}

function moveTargetsOf(
  lists: readonly NoteListResponse[],
  currentListId: string | null,
  inboxName: string,
): MoveTarget[] {
  const inbox: MoveTarget[] = currentListId === null ? [] : [{ id: null, name: inboxName }]

  return [
    ...inbox,
    ...sortNoteLists(lists)
      .filter((list) => list.id !== currentListId)
      .map((list) => ({ id: list.id, name: list.name })),
  ]
}

function moveErrorKey(error: unknown): string {
  if (error instanceof ApiException) {
    if (error.code === ErrorCode.NOTE_LIST_NOT_FOUND) {
      return 'notes.error.note_list_not_found'
    }

    if (error.code === ErrorCode.NOTE_ARCHIVED) {
      return 'notes.error.note_archived'
    }
  }

  return 'notes.move.error'
}

interface MoveTargetListProps {
  readonly targets: readonly MoveTarget[]
  readonly pending: boolean
  readonly onChoose: (listId: string | null) => void
}

function MoveTargetList({ targets, pending, onChoose }: MoveTargetListProps): ReactElement {
  return (
    <div className={styles.moveTargets}>
      {targets.map((target) => (
        <button
          key={target.id ?? 'inbox'}
          type="button"
          className={styles.moveTarget}
          disabled={pending}
          onClick={() => {
            onChoose(target.id)
          }}
        >
          {target.name}
        </button>
      ))}
    </div>
  )
}

interface NoteMoveDialogProps {
  readonly note: NoteResponse
  readonly onClose: () => void
}

function useMoveChoice(noteId: string, onClose: () => void) {
  const { t } = useTranslation()
  const move = useMoveNote()
  const inFlight = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const choose = (listId: string | null): void => {
    if (inFlight.current) {
      return
    }

    inFlight.current = true
    setError(null)
    move.mutate(
      { id: noteId, listId },
      {
        onSuccess: () => {
          inFlight.current = false
          onClose()
        },
        onError: (failure) => {
          inFlight.current = false
          setError(t(moveErrorKey(failure)))
        },
      },
    )
  }

  return { choose, error, pending: move.isPending }
}

/** Moves an active note to one other list, including the virtual Inbox. */
export function NoteMoveDialog({ note, onClose }: NoteMoveDialogProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const { choose, error, pending } = useMoveChoice(note.id, onClose)
  const targets = moveTargetsOf(lists.data ?? [], note.listId ?? null, t('notes.detail.inboxName'))

  return (
    <AppDialog title={t('notes.move.title')} onClose={onClose} compact>
      <Stack gap="sm">
        <Text size="sm">{t('notes.move.label')}</Text>
        {lists.isPending ? <Skeleton height="3rem" /> : null}
        {lists.isPending ? null : (
          <MoveTargetList targets={targets} pending={pending} onChoose={choose} />
        )}
        {error === null ? null : <Alert color="red">{error}</Alert>}
      </Stack>
    </AppDialog>
  )
}
