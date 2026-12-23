import { Text, UnstyledButton } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { IconChevronDown } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useActiveTaskLists } from '../api/taskLists.queries'
import { useTaskTagOptions } from '../api/tasks.queries'
import { useTaskColumns } from '../kanban/api/kanban.queries'
import { propertyDescriptors } from './propertyDescriptors'
import type { PropertyDescriptor } from './propertyDescriptors'
import type { TaskEditorProperty, TaskEditorValues } from './taskEditorModel'
import styles from './taskEditor.module.css'

const PROPERTIES_ICON_SIZE = '1rem'

interface AllPropertiesProps {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly today: string
  readonly columnVisible: boolean
  readonly onOpen: (property: TaskEditorProperty) => void
}

interface PropertiesToggleProps {
  readonly open: boolean
  readonly onToggle: () => void
}

function PropertiesToggle({ open, onToggle }: PropertiesToggleProps): ReactElement {
  const { t } = useTranslation()

  return (
    <UnstyledButton className={styles.propertiesToggle} aria-expanded={open} onClick={onToggle}>
      <span>{t('tasks.editor.properties')}</span>
      <IconChevronDown
        className={styles.propertiesChevron}
        data-open={open ? true : undefined}
        size={PROPERTIES_ICON_SIZE}
        aria-hidden
      />
    </UnstyledButton>
  )
}

interface PropertyRowProps {
  readonly descriptor: PropertyDescriptor
  readonly onOpen: (property: TaskEditorProperty) => void
}

function PropertyRow({ descriptor, onOpen }: PropertyRowProps): ReactElement {
  const { t } = useTranslation()

  return (
    <UnstyledButton
      className={styles.propertyRow}
      onClick={() => {
        onOpen(descriptor.property)
      }}
    >
      <span>{descriptor.label}</span>{' '}
      <Text component="span" size="sm" c="dimmed" className={styles.propertyRowValue}>
        {descriptor.value ?? t('tasks.editor.none')}
      </Text>
    </UnstyledButton>
  )
}

interface PropertyRowsProps {
  readonly descriptors: readonly PropertyDescriptor[]
  readonly onOpen: (property: TaskEditorProperty) => void
}

function PropertyRows({ descriptors, onOpen }: PropertyRowsProps): ReactElement {
  return (
    <div className={styles.propertyRows}>
      {descriptors.map((descriptor) => (
        <PropertyRow key={descriptor.property} descriptor={descriptor} onOpen={onOpen} />
      ))}
    </div>
  )
}

/**
 * The phone "all properties" section: it expands inside the editor page, never
 * in a sheet, so the label and its value stay on one 44 px row.
 */
export function AllProperties({
  form,
  today,
  columnVisible,
  onOpen,
}: AllPropertiesProps): ReactElement {
  const { t, i18n } = useTranslation()
  const lists = useActiveTaskLists()
  const tags = useTaskTagOptions()
  const columns = useTaskColumns(form.values.listId)
  const [open, setOpen] = useState(false)
  const descriptors = propertyDescriptors({
    t,
    locale: i18n.language,
    values: form.values,
    lists: lists.data ?? [],
    columns: columns.data ?? [],
    tags: tags.data ?? [],
    errors: form.errors,
    today,
    columnVisible,
  })

  return (
    <div className={styles.allProperties}>
      <PropertiesToggle
        open={open}
        onToggle={() => {
          setOpen(!open)
        }}
      />
      {open ? <PropertyRows descriptors={descriptors} onOpen={onOpen} /> : null}
    </div>
  )
}
