import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteAppendResponse, NoteResponse } from '../../../shared/api/generated/types'
import { AppDialog } from '../../../shared/ui'
import { useAppendChoices } from '../api/notes.queries'
import { notePreview, noteTitleText, isEncrypted } from '../model'
import styles from '../notes.module.css'
import { NoteAppendForm } from './NoteAppendForm'

interface NoteChoicesProps {
  readonly notes: readonly NoteResponse[]
  readonly onSelect: (note: NoteResponse) => void
}

function NoteChoices({ notes, onSelect }: NoteChoicesProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm">
      <Text size="sm">{t('notes.append.chooseNote')}</Text>
      <div className={styles.appendList}>
        {notes.map((note) => (
          <button
            key={note.id}
            type="button"
            className={styles.appendNote}
            onClick={() => {
              onSelect(note)
            }}
          >
            <span>{noteTitleText(note, t('notes.list.noTitle'))}</span>
            <span className={styles.appendNotePreview}>{notePreview(note)}</span>
          </button>
        ))}
      </div>
    </Stack>
  )
}

interface GlobalAppendDialogProps {
  readonly onClose: () => void
  readonly onAppended?: (result: NoteAppendResponse, fragment: string) => void
}

function AppendChoicesState({
  onSelect,
}: {
  readonly onSelect: (note: NoteResponse) => void
}): ReactElement {
  const { t } = useTranslation()
  const choices = useAppendChoices()
  const appendable = choices.data?.filter((note) => !isEncrypted(note)) ?? []

  if (choices.isPending) {
    return <Skeleton height="3rem" />
  }

  if (choices.isError) {
    return (
      <Alert color="red" title={t('notes.append.loadNotesError')}>
        <Button
          variant="default"
          onClick={() => {
            void choices.refetch()
          }}
        >
          {t('notes.editor.retry')}
        </Button>
      </Alert>
    )
  }

  if (appendable.length === 0) {
    return <Text size="sm">{t('notes.append.noNotes')}</Text>
  }

  return <NoteChoices notes={choices.data} onSelect={onSelect} />
}

/** The global "Doklej do notatki" action: pick an active note, then append text. */
export function GlobalAppendDialog({ onClose, onAppended }: GlobalAppendDialogProps): ReactElement {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<NoteResponse | null>(null)
  const appended = (result: NoteAppendResponse, fragment: string): void => {
    onAppended?.(result, fragment)
    onClose()
  }

  return (
    <AppDialog title={t('notes.append.title')} onClose={onClose}>
      {selected === null ? (
        <AppendChoicesState onSelect={setSelected} />
      ) : (
        <NoteAppendForm note={selected} onCancel={onClose} onAppended={appended} />
      )}
    </AppDialog>
  )
}
