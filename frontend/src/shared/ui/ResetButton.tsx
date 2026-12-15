import { Button } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { TOUCH_TARGET_REM } from './tokens'

interface ResetButtonProps {
  readonly label?: string | undefined
  readonly disabled?: boolean | undefined
  readonly onClick: () => void
  readonly children: ReactNode
}

/** "Restore default" next to a setting's caption: the same small size as the caption. */
export function ResetButton({
  label,
  disabled,
  onClick,
  children,
}: ResetButtonProps): ReactElement {
  return (
    <Button
      variant="subtle"
      size="compact-xs"
      aria-label={label}
      disabled={disabled === true}
      onClick={onClick}
      style={{ minHeight: TOUCH_TARGET_REM, fontSize: 'var(--mantine-font-size-xs)' }}
    >
      {children}
    </Button>
  )
}
