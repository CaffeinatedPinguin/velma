import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import { useNote } from '../api/notes.queries'
import type { NoteActions } from '../components/noteActions'
import type { AppendHighlight } from '../components/useNoteModes'
import { NoteEditor } from './NoteEditor'

interface NoteInspectorProps {
  readonly noteId: string
  readonly highlight: AppendHighlight | null
  readonly actions: NoteActions
  readonly onClose: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

interface InspectorErrorProps {
  readonly error: Error
  readonly onRetry: () => void
  readonly onClose: () => void
}

function InspectorError({ error, onRetry, onClose }: InspectorErrorProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="sm" p="md">
      {isNotFoundException(error) ? (
        <Text size="sm">{t('notes.detail.notFound')}</Text>
      ) : (
        <Alert color="red" title={t('notes.detail.loadError')}>
          <Button variant="default" onClick={onRetry}>
            {t('notes.list.retry')}
          </Button>
        </Alert>
      )}
      <Button variant="default" onClick={onClose}>
        {t('common.close')}
      </Button>
    </Stack>
  )
}

/** Loads the open note and hands it to the editor, which follows later changes of it. */
export function NoteInspector({
  noteId,
  highlight,
  actions,
  onClose,
  onDirtyChange,
}: NoteInspectorProps): ReactElement {
  const note = useNote(noteId)
  if (note.data !== undefined) {
    return (
      <NoteEditor
        note={note.data}
        listId={note.data.listId ?? null}
        actions={actions}
        highlight={highlight?.noteId === noteId ? highlight : null}
        onClose={onClose}
        onDirtyChange={onDirtyChange}
      />
    )
  }
  if (note.isError) {
    return (
      <InspectorError
        error={note.error}
        onClose={onClose}
        onRetry={() => {
          void note.refetch()
        }}
      />
    )
  }
  return (
    <Stack gap="sm" p="md">
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton height="5rem" />
    </Stack>
  )
}
