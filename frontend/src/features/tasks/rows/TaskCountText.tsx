import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { taskCountForm } from '../model'

interface TaskCountTextProps {
  readonly count: number
}

/** The count in the form of the interface language; both bundles share the keys. */
export function TaskCountText({ count }: TaskCountTextProps): ReactElement {
  const { t } = useTranslation()

  return <>{t(`tasks.count.${taskCountForm(count)}`, { count })}</>
}
