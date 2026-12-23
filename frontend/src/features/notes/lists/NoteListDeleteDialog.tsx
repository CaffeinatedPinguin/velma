import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiException, isNotFoundException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeleteNoteList } from './noteLists.queries'

interface NoteListDeleteBodyProps {
  readonly error: string | null
  readonly loading: boolean
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

function DeleteBody({
  error,
  loading,
  onCancel,
  onConfirm,
}: NoteListDeleteBodyProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="md">
      <Text size="sm">{t('notes.lists.deleteText')}</Text>
      {error === null ? null : <Alert color="red">{error}</Alert>}
      <DialogFooter>
        <Button variant="default" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button color="red" loading={loading} onClick={onConfirm}>
          {t('notes.lists.deleteList')}
        </Button>
      </DialogFooter>
    </Stack>
  )
}

function deleteErrorMessage(error: unknown, t: (key: string) => string): string {
  const notEmpty = error instanceof ApiException && error.code === ErrorCode.NOTE_LIST_NOT_EMPTY

  return t(notEmpty ? 'notes.error.note_list_not_empty' : 'notes.lists.deleteError')
}

interface NoteListDeleteDialogProps {
  readonly list: NoteListResponse
  readonly onClose: () => void
  readonly onDeleted: () => void
  readonly onMissing: () => void
}

function useDeleteConfirm(listId: string, onDeleted: () => void, onMissing: () => void) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)
  const deleteList = useDeleteNoteList()
  const confirm = (): void => {
    if (inFlight.current) {
      return
    }

    inFlight.current = true
    setError(null)
    deleteList.mutate(listId, {
      onSuccess: () => {
        inFlight.current = false
        onDeleted()
      },
      onError: (failure) => {
        inFlight.current = false
        if (isNotFoundException(failure)) {
          onMissing()

          return
        }

        setError(deleteErrorMessage(failure, t))
      },
    })
  }

  return { confirm, error, pending: deleteList.isPending }
}

export function NoteListDeleteDialog({
  list,
  onClose,
  onDeleted,
  onMissing,
}: NoteListDeleteDialogProps): ReactElement {
  const { t } = useTranslation()
  const { confirm, error, pending } = useDeleteConfirm(list.id, onDeleted, onMissing)

  return (
    <AppDialog
      title={t('notes.lists.deleteTitle', { name: list.name })}
      onClose={onClose}
      icon={IconTrash}
    >
      <DeleteBody error={error} loading={pending} onCancel={onClose} onConfirm={confirm} />
    </AppDialog>
  )
}
