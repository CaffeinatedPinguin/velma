import { VisuallyHidden } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { taskCountForm } from '../model'

interface TaskShortCountProps {
  readonly count: number
  readonly className: string | undefined
}

/** The bare number of a card header; the full phrase is its tooltip and speech. */
export function TaskShortCount({ count, className }: TaskShortCountProps): ReactElement {
  const { t } = useTranslation()
  const full = t(`tasks.count.${taskCountForm(count)}`, { count })

  return (
    <span className={className} title={full}>
      <span aria-hidden>{count}</span>
      <VisuallyHidden>{full}</VisuallyHidden>
    </span>
  )
}
