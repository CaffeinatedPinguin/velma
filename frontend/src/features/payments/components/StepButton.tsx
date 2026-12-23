import type { ReactElement, ReactNode } from 'react'
import { TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'

interface StepButtonProps {
  readonly label: string
  readonly icon: ReactNode
  readonly disabled?: boolean
  readonly onClick: () => void
}

/** An icon button of a period switch: the previous and the next month or window. */
export function StepButton({
  label,
  icon,
  disabled = false,
  onClick,
}: StepButtonProps): ReactElement {
  return (
    <TooltipActionIcon
      variant="subtle"
      color="gray"
      size={TOUCH_TARGET_REM}
      label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
    </TooltipActionIcon>
  )
}
