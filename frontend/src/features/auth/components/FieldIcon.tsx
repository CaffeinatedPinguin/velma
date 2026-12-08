import { Tooltip } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { TOOLTIP_EVENTS } from '../../../shared/ui'

/** A decorative field or button icon that still says what it is on hover. */
export function FieldIcon({
  label,
  children,
}: {
  readonly label: string
  readonly children: ReactNode
}): ReactElement {
  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
      <span aria-hidden>{children}</span>
    </Tooltip>
  )
}
