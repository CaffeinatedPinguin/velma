import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { useNote } from '../api/notes.queries'
import type { NoteActions } from '../components/noteActions'
import type { AppendHighlight } from '../components/useNoteModes'
import { NoteEditor } from './NoteEditor'
import { NotePreview } from './NotePreview'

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

type OpenNoteProps = Omit<NoteInspectorProps, 'noteId'> & { readonly note: NoteResponse }

/** A preview first, the editor after "Edytuj". */
function OpenNote({ note, highlight, actions, onClose, onDirtyChange }: OpenNoteProps) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <NoteEditor
        note={note}
        listId={note.listId ?? null}
        actions={actions}
        onClose={onClose}
        onDirtyChange={onDirtyChange}
      />
    )
  }

  return (
    <NotePreview
      note={note}
      actions={actions}
      highlight={highlight?.noteId === note.id ? highlight : null}
      onClose={onClose}
      onEdit={() => {
        setEditing(true)
      }}
    />
  )
}

/** Loads the open note and follows later changes of it. */
export function NoteInspector({ noteId, ...rest }: NoteInspectorProps): ReactElement {
  const note = useNote(noteId)
  const { onClose } = rest

  if (note.data !== undefined) {
    return <OpenNote note={note.data} {...rest} />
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
