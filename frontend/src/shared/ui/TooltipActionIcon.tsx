import { ActionIcon, Tooltip } from '@mantine/core'
import type { ActionIconProps } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { forwardRef } from 'react'
import { TOOLTIP_EVENTS } from './tokens'

interface TooltipActionIconProps extends ActionIconProps {
  readonly label: string
  readonly children: ReactNode
  readonly onClick?: () => void
}

/**
 * An icon-only button: the visible tooltip repeats its accessible name, so a
 * pointer user learns what the icon does and a keyboard user sees it on focus.
 */
export const TooltipActionIcon = forwardRef<HTMLButtonElement, TooltipActionIconProps>(
  function TooltipActionIcon({ label, children, ...rest }, ref): ReactElement {
    return (
      <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
        <ActionIcon ref={ref} {...rest} aria-label={label}>
          {children}
        </ActionIcon>
      </Tooltip>
    )
  },
)
