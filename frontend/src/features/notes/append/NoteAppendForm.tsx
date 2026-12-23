import { Alert, Button, Stack, Text, Textarea } from '@mantine/core'
import type { KeyboardEvent, ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteAppendResponse, NoteResponse } from '../../../shared/api/generated/types'
import styles from '../notes.module.css'
import { ClipboardAppendButton } from './ClipboardAppendButton'
import { useAppendAction } from './useAppendAction'
import type { AppendAction } from './useAppendAction'

interface NoteAppendFormProps {
  readonly note: NoteResponse
  readonly onCancel: () => void
  readonly onAppended: (result: NoteAppendResponse, fragment: string) => void
}

interface AppendFooterProps {
  readonly blank: boolean
  readonly tooLong: boolean
  readonly errorText: string | null
  readonly failed: boolean
  readonly pending: boolean
  readonly onSubmit: () => void
}

function AppendFooter(props: AppendFooterProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      {props.errorText === null ? null : (
        <Text className={styles.errorText}>{props.errorText}</Text>
      )}
      {props.failed ? (
        <Alert color="red" title={t('notes.append.error')}>
          <Button variant="default" onClick={props.onSubmit}>
            {t('notes.editor.retry')}
          </Button>
        </Alert>
      ) : null}
      <Button
        loading={props.pending}
        disabled={props.blank || props.tooLong}
        onClick={props.onSubmit}
      >
        {props.pending ? t('notes.append.working') : t('notes.append.button')}
      </Button>
    </>
  )
}

function isSubmitShortcut(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
  return event.key === 'Enter' && (event.ctrlKey || event.metaKey)
}

interface FragmentFieldProps {
  readonly action: AppendAction
  readonly onCancel: () => void
}

/** Ctrl+Enter appends and Escape leaves the composer. */
function FragmentField({ action, onCancel }: FragmentFieldProps): ReactElement {
  const { t } = useTranslation()
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.nativeEvent.isComposing) {
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()

      return
    }

    if (isSubmitShortcut(event)) {
      event.preventDefault()
      action.submit()
    }
  }

  return (
    <Textarea
      label={t('notes.append.fragmentLabel')}
      placeholder={t('notes.append.fragmentPlaceholder')}
      value={action.text}
      readOnly={action.pending}
      onChange={(event) => {
        action.setText(event.currentTarget.value)
      }}
      onKeyDown={onKeyDown}
    />
  )
}

export function NoteAppendForm({ note, onCancel, onAppended }: NoteAppendFormProps): ReactElement {
  const action = useAppendAction({ note, onAppended })

  return (
    <Stack gap="sm">
      <FragmentField action={action} onCancel={onCancel} />
      <AppendFooter
        blank={action.blank}
        tooLong={action.tooLong}
        errorText={action.errorText}
        failed={action.failed}
        pending={action.pending}
        onSubmit={action.submit}
      />
      <ClipboardAppendButton
        hasText={action.text !== ''}
        pending={action.pending}
        onText={action.submitText}
      />
    </Stack>
  )
}
