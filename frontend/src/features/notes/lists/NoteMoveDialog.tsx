import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { NoteListResponse, NoteResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useNoteLists } from '../api/notes.queries'
import { isEncrypted, sortNoteLists } from '../model'
import styles from './lists.module.css'
import { useMoveNote } from './noteLists.queries'

interface MoveTarget {
  readonly id: string | null
  readonly name: string
  readonly encrypted: boolean
}

function moveTargetsOf(
  lists: readonly NoteListResponse[],
  currentListId: string | null,
  inboxName: string,
): MoveTarget[] {
  const inbox: MoveTarget[] =
    currentListId === null ? [] : [{ id: null, name: inboxName, encrypted: false }]

  return [
    ...inbox,
    ...sortNoteLists(lists)
      .filter((list) => list.id !== currentListId)
      .map((list) => ({ id: list.id, name: list.name, encrypted: list.encrypted })),
  ]
}

function moveErrorKey(error: unknown): string {
  if (error instanceof ApiException) {
    if (error.code === ErrorCode.NOTE_LIST_NOT_FOUND) {
      return 'notes.error.note_list_not_found'
    }

    if (error.code === ErrorCode.NOTE_HAS_ATTACHMENTS) {
      return 'notes.error.note_has_attachments'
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
  readonly onChoose: (target: MoveTarget) => void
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
            onChoose(target)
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

interface CrossingConfirmProps {
  readonly target: MoveTarget
  readonly pending: boolean
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

/** Entering or leaving encryption changes what the server can read, so it is confirmed. */
function CrossingConfirm({ target, pending, onCancel, onConfirm }: CrossingConfirmProps) {
  const { t } = useTranslation()
  const key = target.encrypted ? 'notes.move.encrypt' : 'notes.move.decrypt'

  return (
    <AppDialog title={t(`${key}Title`)} onClose={onCancel}>
      <Stack gap="md">
        <Text size="sm">{t(`${key}Text`, { name: target.name })}</Text>
        <DialogFooter>
          <Button variant="default" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button loading={pending} onClick={onConfirm}>
            {t('notes.move.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}

/** Moves an active note to one other list, including the virtual Inbox. */
export function NoteMoveDialog({ note, onClose }: NoteMoveDialogProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const { choose, error, pending } = useMoveChoice(note.id, onClose)
  const targets = moveTargetsOf(lists.data ?? [], note.listId ?? null, t('notes.detail.inboxName'))
  const [crossing, setCrossing] = useState<MoveTarget | null>(null)
  const pick = (target: MoveTarget): void => {
    if (target.encrypted === isEncrypted(note)) {
      choose(target.id)
    } else {
      setCrossing(target)
    }
  }

  if (crossing !== null && error === null) {
    return (
      <CrossingConfirm
        target={crossing}
        pending={pending}
        onCancel={onClose}
        onConfirm={() => {
          choose(crossing.id)
        }}
      />
    )
  }

  return (
    <AppDialog title={t('notes.move.title')} onClose={onClose} compact>
      <Stack gap="sm">
        <Text size="sm">{t('notes.move.label')}</Text>
        {lists.isPending ? <Skeleton height="3rem" /> : null}
        {lists.isPending ? null : (
          <MoveTargetList targets={targets} pending={pending} onChoose={pick} />
        )}
        {error === null ? null : <Alert color="red">{error}</Alert>}
      </Stack>
    </AppDialog>
  )
}
