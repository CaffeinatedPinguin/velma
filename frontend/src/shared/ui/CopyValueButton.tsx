import { CopyButton } from '@mantine/core'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from './tokens'
import { TooltipActionIcon } from './TooltipActionIcon'

interface CopyValueButtonProps {
  /** The text that goes to the clipboard. */
  readonly value: string
  /** What is copied, for the accessible name: "Kopiuj numer konta". */
  readonly what: string
}

const ICON_SIZE = '1rem'

/** An icon button that copies a value and says so, in its name and to a screen reader. */
export function CopyValueButton({ value, what }: CopyValueButtonProps): ReactElement {
  const { t } = useTranslation()

  return (
    <CopyButton value={value} timeout={2000}>
      {({ copied, copy }) => (
        <TooltipActionIcon
          label={copied ? t('common.copied') : t('common.copyWhat', { what })}
          variant="subtle"
          style={{ minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM }}
          onClick={copy}
        >
          {copied ? (
            <IconCheck size={ICON_SIZE} aria-hidden />
          ) : (
            <IconCopy size={ICON_SIZE} aria-hidden />
          )}
        </TooltipActionIcon>
      )}
    </CopyButton>
  )
}
