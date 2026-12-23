import { Button, Text, Tooltip } from '@mantine/core'
import { IconClipboard } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOOLTIP_EVENTS } from '../../../shared/ui'
import styles from '../notes.module.css'
import { canReadClipboard, useClipboardPaste } from './useClipboardPaste'

interface ClipboardAppendButtonProps {
  /** The field already holds a text, which a paste would replace. */
  readonly hasText: boolean
  readonly pending: boolean
  readonly onText: (text: string) => void
}

function blockedReason(supported: boolean, hasText: boolean): string | null {
  if (!supported) {
    return 'notes.append.pasteUnsupported'
  }

  return hasText ? 'notes.append.pasteHasText' : null
}

/** The second way to append: the clipboard goes to the note without typing. */
export function ClipboardAppendButton({
  hasText,
  pending,
  onText,
}: ClipboardAppendButtonProps): ReactElement {
  const { t } = useTranslation()
  const { error, paste } = useClipboardPaste(onText)
  const reason = blockedReason(canReadClipboard(), hasText)

  return (
    <>
      <Tooltip
        label={reason === null ? '' : t(reason)}
        events={TOOLTIP_EVENTS}
        disabled={reason === null}
        withArrow
        multiline
      >
        <Button
          variant="default"
          leftSection={<IconClipboard size="1rem" aria-hidden />}
          loading={pending}
          {...(reason === null ? {} : { 'data-disabled': true, 'aria-disabled': true })}
          onClick={reason === null ? paste : undefined}
        >
          {t('notes.append.pasteButton')}
        </Button>
      </Tooltip>
      {error === null ? null : <Text className={styles.errorText}>{t(error)}</Text>}
    </>
  )
}
