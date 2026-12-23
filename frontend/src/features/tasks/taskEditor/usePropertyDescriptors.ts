import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useActiveTaskLists } from '../api/taskLists.queries'
import { useTaskTagOptions } from '../api/tasks.queries'
import { useTaskColumns } from '../kanban/api/kanban.queries'
import { propertyDescriptors } from './propertyDescriptors'
import type { PropertyDescriptor } from './propertyDescriptors'
import type { TaskEditorValues } from './taskEditorModel'

interface DescriptorOptions {
  readonly values: TaskEditorValues
  readonly errors: Readonly<Record<string, ReactNode>>
  readonly today: string
  readonly columnVisible: boolean
}

/** The properties of a draft with their names resolved, for the form and the preview. */
export function usePropertyDescriptors({
  values,
  errors,
  today,
  columnVisible,
}: DescriptorOptions): readonly PropertyDescriptor[] {
  const { t, i18n } = useTranslation()
  const lists = useActiveTaskLists()
  const tags = useTaskTagOptions()
  const columns = useTaskColumns(values.listId)

  return propertyDescriptors({
    t,
    locale: i18n.language,
    values,
    lists: lists.data ?? [],
    columns: columns.data ?? [],
    tags: tags.data ?? [],
    errors,
    today,
    columnVisible,
  })
}
