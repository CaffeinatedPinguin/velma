import {
  IconBell,
  IconCalendar,
  IconColumns,
  IconFlag,
  IconList,
  IconRepeat,
  IconTag,
} from '@tabler/icons-react'
import type { Icon } from '@tabler/icons-react'
import type { TFunction } from 'i18next'
import { createElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { TaskPriority } from '../../../shared/api/generated/enums'
import type {
  KanbanColumnResponse,
  TagResponse,
  TaskListResponse,
} from '../../../shared/api/generated/types'
import { PRIORITY_ICON } from '../rows/priorityIcons'
import { dueSummaryOf, TaskEditorProperty } from './taskEditorModel'
import type { TaskEditorValues } from './taskEditorModel'
import { reminderText } from './taskEditorReminders'

const PREVIEW_ICON_SIZE = '1rem'
const PROPERTY_SEPARATOR = ', '

const PRIORITY_KEY = {
  [TaskPriority.HIGH]: 'high',
  [TaskPriority.MEDIUM]: 'medium',
  [TaskPriority.LOW]: 'low',
  [TaskPriority.NONE]: 'none',
} as const

export interface PropertyInput {
  readonly t: TFunction
  readonly locale: string
  readonly values: TaskEditorValues
  readonly lists: readonly TaskListResponse[]
  readonly columns: readonly KanbanColumnResponse[]
  readonly tags: readonly TagResponse[]
  readonly errors: Readonly<Record<string, ReactNode>>
  readonly today: string
  /** An edited task hides the column while its draft list differs from the stored one. */
  readonly columnVisible: boolean
}

export interface PropertyDescriptor {
  readonly property: TaskEditorProperty
  readonly label: string
  readonly value: string | null
  readonly icon: ReactElement
  readonly set: boolean
  readonly invalid: boolean
  readonly priority: TaskPriority | null
}

function iconOf(icon: Icon): ReactElement {
  return createElement(icon, { size: PREVIEW_ICON_SIZE, 'aria-hidden': true })
}

function hasError(errors: Readonly<Record<string, ReactNode>>, key: string): boolean {
  return Object.keys(errors).some((path) => path === key || path.startsWith(`${key}.`))
}

function dueInvalid(errors: Readonly<Record<string, ReactNode>>): boolean {
  return hasError(errors, 'startDate') || hasError(errors, 'startAt') || hasError(errors, 'zone')
}

function listText(
  lists: readonly TaskListResponse[],
  values: TaskEditorValues,
  t: TFunction,
): string {
  if (values.listId === null) {
    return t('tasks.inbox')
  }

  const found = lists.find((list) => list.id === values.listId)

  return found?.name ?? t('tasks.inbox')
}

function tagText(tagIds: readonly string[], tags: readonly TagResponse[]): string {
  const names = tagIds.map((id) => tags.find((tag) => tag.id === id)?.name ?? id)

  return names.join(PROPERTY_SEPARATOR)
}

function dueLabel(input: PropertyInput): string | null {
  const { t, locale, values, today } = input

  return dueSummaryOf(values, today, locale, {
    today: t('tasks.due.preset.today'),
    tomorrow: t('tasks.due.preset.tomorrow'),
  })
}

function priorityValue(values: TaskEditorValues, t: TFunction): string | null {
  if (values.priority === TaskPriority.NONE) {
    return null
  }

  return t(`tasks.priority.${PRIORITY_KEY[values.priority]}`)
}

function recurrenceValue(values: TaskEditorValues, t: TFunction): string | null {
  if (values.recurrence === null) {
    return null
  }

  return t(`tasks.recurrence.${values.recurrence.toLowerCase()}`)
}

function remindersValue(values: TaskEditorValues, t: TFunction): string | null {
  if (values.reminders.length === 0) {
    return null
  }

  const texts = values.reminders.map((minutes) => reminderText(minutes, t))

  return texts.join(PROPERTY_SEPARATOR)
}

function dueProperty(input: PropertyInput): PropertyDescriptor {
  const { t, errors } = input
  const due = dueLabel(input)

  return {
    property: TaskEditorProperty.DUE,
    label: t('tasks.editor.due'),
    value: due,
    icon: iconOf(IconCalendar),
    set: due !== null,
    invalid: dueInvalid(errors),
    priority: null,
  }
}

function listProperty(input: PropertyInput): PropertyDescriptor {
  const { t, values, lists, errors } = input

  return {
    property: TaskEditorProperty.LIST,
    label: t('tasks.editor.list'),
    value: listText(lists, values, t),
    icon: iconOf(IconList),
    set: true,
    invalid: hasError(errors, 'listId'),
    priority: null,
  }
}

function columnText(
  columns: readonly KanbanColumnResponse[],
  values: TaskEditorValues,
): string | null {
  if (values.kanbanColumnId === null) {
    return null
  }

  return columns.find((column) => column.id === values.kanbanColumnId)?.name ?? null
}

function columnProperty(input: PropertyInput): PropertyDescriptor {
  const { t, values, columns, errors } = input

  return {
    property: TaskEditorProperty.COLUMN,
    label: t('tasks.editor.column'),
    value: columnText(columns, values),
    icon: iconOf(IconColumns),
    set: values.kanbanColumnId !== null,
    invalid: hasError(errors, 'kanbanColumnId'),
    priority: null,
  }
}

function priorityProperty(input: PropertyInput): PropertyDescriptor {
  const { t, values, errors } = input

  return {
    property: TaskEditorProperty.PRIORITY,
    label: t('tasks.editor.priority'),
    value: priorityValue(values, t),
    icon: iconOf(values.priority === TaskPriority.NONE ? IconFlag : PRIORITY_ICON[values.priority]),
    set: values.priority !== TaskPriority.NONE,
    invalid: hasError(errors, 'priority'),
    priority: values.priority,
  }
}

function recurrenceProperty(input: PropertyInput): PropertyDescriptor {
  const { t, values, errors } = input

  return {
    property: TaskEditorProperty.RECURRENCE,
    label: t('tasks.editor.recurrence'),
    value: recurrenceValue(values, t),
    icon: iconOf(IconRepeat),
    set: values.recurrence !== null,
    invalid: hasError(errors, 'recurrence'),
    priority: null,
  }
}

function remindersProperty(input: PropertyInput): PropertyDescriptor {
  const { t, values, errors } = input

  return {
    property: TaskEditorProperty.REMINDERS,
    label: t('tasks.editor.reminders'),
    value: remindersValue(values, t),
    icon: iconOf(IconBell),
    set: values.reminders.length > 0,
    invalid: hasError(errors, 'reminders'),
    priority: null,
  }
}

function tagsProperty(input: PropertyInput): PropertyDescriptor {
  const { t, values, tags, errors } = input

  return {
    property: TaskEditorProperty.TAGS,
    label: t('tasks.editor.tags'),
    value: values.tagIds.length === 0 ? null : tagText(values.tagIds, tags),
    icon: iconOf(IconTag),
    set: values.tagIds.length > 0,
    invalid: hasError(errors, 'tagIds'),
    priority: null,
  }
}

/** The six property chips of the editor, in the mockup order; the column only for a kanban list. */
export function propertyDescriptors(input: PropertyInput): readonly PropertyDescriptor[] {
  const column = input.columnVisible && input.columns.length > 0 ? [columnProperty(input)] : []

  return [
    dueProperty(input),
    listProperty(input),
    ...column,
    priorityProperty(input),
    recurrenceProperty(input),
    remindersProperty(input),
    tagsProperty(input),
  ]
}
