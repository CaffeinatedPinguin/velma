import { Tooltip } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TOOLTIP_EVENTS } from '../../../shared/ui'
import { useActiveTaskLists } from '../api/taskLists.queries'
import { useTaskTagOptions } from '../api/tasks.queries'
import { useTaskColumns } from '../kanban/api/kanban.queries'
import { propertyDescriptors } from './propertyDescriptors'
import type { PropertyDescriptor } from './propertyDescriptors'
import type { TaskEditorProperty, TaskEditorValues } from './taskEditorModel'
import { inspectorStyles as styles } from '../../../shared/ui'

const PROPERTY_LABEL_SEPARATOR = ': '

interface TaskEditorPropertiesProps {
  readonly values: TaskEditorValues
  readonly errors: Readonly<Record<string, ReactNode>>
  readonly today: string
  readonly columnVisible: boolean
  readonly onOpen: (property: TaskEditorProperty) => void
}

function propertyLabel(descriptor: PropertyDescriptor, noneLabel: string): string {
  const value = descriptor.value ?? noneLabel
  return `${descriptor.label}${PROPERTY_LABEL_SEPARATOR}${value}`
}

interface PropertyValueProps {
  readonly descriptor: PropertyDescriptor
}

function PropertyValue({ descriptor }: PropertyValueProps): ReactElement | null {
  if (!descriptor.set || descriptor.value === null) {
    return null
  }
  return <span className={styles.propertyText}>{descriptor.value}</span>
}

interface PropertyButtonProps {
  readonly descriptor: PropertyDescriptor
  readonly onClick: () => void
}

function PropertyButton({ descriptor, onClick }: PropertyButtonProps): ReactElement {
  const { t } = useTranslation()
  const label = propertyLabel(descriptor, t('tasks.editor.none'))
  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
      <button
        type="button"
        className={styles.propertyButton}
        data-property={descriptor.property}
        data-set={descriptor.set}
        data-invalid={descriptor.invalid}
        data-priority={descriptor.priority ?? undefined}
        aria-label={label}
        onClick={onClick}
      >
        <span className={styles.propertyIcon}>{descriptor.icon}</span>
        <PropertyValue descriptor={descriptor} />
      </button>
    </Tooltip>
  )
}

/** The icon row above the footer; every value is text, never colour alone. */
export function TaskEditorProperties({
  values,
  errors,
  today,
  columnVisible,
  onOpen,
}: TaskEditorPropertiesProps): ReactElement {
  const { t, i18n } = useTranslation()
  const lists = useActiveTaskLists()
  const tags = useTaskTagOptions()
  const columns = useTaskColumns(values.listId)
  const descriptors = propertyDescriptors({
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
  return (
    <div className={styles.propertyBar}>
      {descriptors.map((descriptor) => (
        <PropertyButton
          key={descriptor.property}
          descriptor={descriptor}
          onClick={() => {
            onOpen(descriptor.property)
          }}
        />
      ))}
    </div>
  )
}
