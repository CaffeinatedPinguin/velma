import { Checkbox, MultiSelect, Radio, Select, Text } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskPriority } from '../../../shared/api/generated/enums'
import { AppDialog, MOBILE_QUERY } from '../../../shared/ui'
import { useActiveTaskLists } from '../api/taskLists.queries'
import { useTaskTagOptions } from '../api/tasks.queries'
import { dueScheduleFields } from '../due/dueSchedule'
import { TaskDueSheet } from '../due/TaskDueSheet'
import { dueValueOf, TaskEditorProperty } from './taskEditorModel'
import type { TaskEditorValues } from './taskEditorModel'
import { dueFieldError, fieldErrorText } from './taskEditorErrors'
import styles from './taskEditor.module.css'

const PRIORITY_OPTIONS: readonly TaskPriority[] = [
  TaskPriority.NONE,
  TaskPriority.LOW,
  TaskPriority.MEDIUM,
  TaskPriority.HIGH,
]

// The API models "no list" as null, a radio value cannot be null.
const INBOX_VALUE = ''

interface SheetOption {
  readonly value: string
  readonly label: string
}

interface FormSheetProps {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly onClose: () => void
  readonly isPhone: boolean
}

/** The API drops the kanban column when the list changes; returning to it restores the column. */
function applyListId(form: UseFormReturnType<TaskEditorValues>, value: string): void {
  const listId = value === INBOX_VALUE ? null : value
  const initial = form.getInitialValues()
  form.setFieldValue('listId', listId)
  form.setFieldValue('kanbanColumnId', listId === initial.listId ? initial.kanbanColumnId : null)
}

function applyPriority(form: UseFormReturnType<TaskEditorValues>, value: string): void {
  const priority = PRIORITY_OPTIONS.find((option) => option === value)
  if (priority !== undefined) {
    form.setFieldValue('priority', priority)
  }
}

function SheetError({ message }: { readonly message: string | undefined }): ReactElement | null {
  return message === undefined ? null : (
    <Text size="sm" c="red">
      {message}
    </Text>
  )
}

interface RadioRowsProps {
  readonly options: readonly SheetOption[]
  readonly selected: string
  readonly onSelect: (value: string) => void
}

/** One 44 px row per option: the label fills the row, so a touch anywhere picks it. */
const ROW_CLASS_NAMES = {
  root: styles.sheetOption,
  body: styles.sheetOptionBody,
  labelWrapper: styles.sheetOptionLabelWrapper,
  label: styles.sheetOptionLabel,
}

/** The phone rows: the options sit in the sheet itself, never in a floating list. */
function RadioRows({ options, selected, onSelect }: RadioRowsProps): ReactElement {
  return (
    <Radio.Group value={selected} onChange={onSelect} className={styles.sheetOptions}>
      {options.map((option) => (
        <Radio
          key={option.value}
          value={option.value}
          label={option.label}
          classNames={ROW_CLASS_NAMES}
          onClick={() => {
            onSelect(option.value)
          }}
        />
      ))}
    </Radio.Group>
  )
}

interface TagRowsProps {
  readonly options: readonly SheetOption[]
  readonly selected: readonly string[]
  readonly onSelect: (value: string[]) => void
}

function TagRows({ options, selected, onSelect }: TagRowsProps): ReactElement {
  return (
    <Checkbox.Group value={[...selected]} onChange={onSelect} className={styles.sheetOptions}>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          value={option.value}
          label={option.label}
          classNames={ROW_CLASS_NAMES}
        />
      ))}
    </Checkbox.Group>
  )
}

function ListSheet({ form, onClose, isPhone }: FormSheetProps): ReactElement {
  const { t } = useTranslation()
  const lists = useActiveTaskLists()
  const options = [
    { value: INBOX_VALUE, label: t('tasks.inbox') },
    ...(lists.data ?? []).map((list) => ({ value: list.id, label: list.name })),
  ]
  const value = form.values.listId ?? INBOX_VALUE
  const error = fieldErrorText(t, form.errors.listId)
  const choose = (chosen: string): void => {
    applyListId(form, chosen)
    onClose()
  }
  if (isPhone) {
    return (
      <AppDialog title={t('tasks.editor.list')} onClose={onClose}>
        <SheetError message={error} />
        <RadioRows options={options} selected={value} onSelect={choose} />
      </AppDialog>
    )
  }
  return (
    <AppDialog title={t('tasks.editor.list')} onClose={onClose}>
      <Select
        label={t('tasks.editor.list')}
        data={options}
        value={value}
        allowDeselect={false}
        error={error}
        onChange={(chosen) => {
          if (chosen !== null) {
            applyListId(form, chosen)
          }
        }}
      />
    </AppDialog>
  )
}

function PrioritySheet({ form, onClose, isPhone }: FormSheetProps): ReactElement {
  const { t } = useTranslation()
  const options = PRIORITY_OPTIONS.map((priority) => ({
    value: priority,
    label: t(`tasks.priority.${priority.toLowerCase()}`),
  }))
  const error = fieldErrorText(t, form.errors.priority)
  const choose = (chosen: string): void => {
    applyPriority(form, chosen)
    onClose()
  }
  if (isPhone) {
    return (
      <AppDialog title={t('tasks.editor.priority')} onClose={onClose}>
        <SheetError message={error} />
        <RadioRows options={options} selected={form.values.priority} onSelect={choose} />
      </AppDialog>
    )
  }
  return (
    <AppDialog title={t('tasks.editor.priority')} onClose={onClose}>
      <Select
        label={t('tasks.editor.priority')}
        data={options}
        value={form.values.priority}
        allowDeselect={false}
        error={error}
        onChange={(chosen) => {
          if (chosen !== null) {
            applyPriority(form, chosen)
          }
        }}
      />
    </AppDialog>
  )
}

function TagsSheet({ form, onClose, isPhone }: FormSheetProps): ReactElement {
  const { t } = useTranslation()
  const tags = useTaskTagOptions()
  const options = (tags.data ?? []).map((tag) => ({ value: tag.id, label: tag.name }))
  const error = fieldErrorText(t, form.errors.tagIds)
  const choose = (tagIds: string[]): void => {
    form.setFieldValue('tagIds', tagIds)
  }
  if (isPhone) {
    return (
      <AppDialog title={t('tasks.editor.tags')} onClose={onClose}>
        <SheetError message={error} />
        {options.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t('tasks.editor.tagsNothingFound')}
          </Text>
        ) : (
          <TagRows options={options} selected={form.values.tagIds} onSelect={choose} />
        )}
      </AppDialog>
    )
  }
  return (
    <AppDialog title={t('tasks.editor.tags')} onClose={onClose}>
      <MultiSelect
        label={t('tasks.editor.tags')}
        placeholder={t('tasks.editor.tagsPlaceholder')}
        nothingFoundMessage={t('tasks.editor.tagsNothingFound')}
        data={options}
        value={form.values.tagIds}
        searchable
        clearable
        disabled={tags.isPending}
        error={error}
        onChange={choose}
      />
    </AppDialog>
  )
}

interface EditorSheetProps {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly open: TaskEditorProperty | null
  readonly isPhone: boolean
  readonly onClose: () => void
}

function EditorSheet({ form, open, isPhone, onClose }: EditorSheetProps): ReactElement | null {
  switch (open) {
    case TaskEditorProperty.LIST:
      return <ListSheet form={form} isPhone={isPhone} onClose={onClose} />
    case TaskEditorProperty.PRIORITY:
      return <PrioritySheet form={form} isPhone={isPhone} onClose={onClose} />
    case TaskEditorProperty.TAGS:
      return <TagsSheet form={form} isPhone={isPhone} onClose={onClose} />
    case TaskEditorProperty.ALL:
    case TaskEditorProperty.DUE:
    case TaskEditorProperty.RECURRENCE:
    case TaskEditorProperty.REMINDERS:
    case null:
      return null
  }
}

interface TaskEditorSheetsProps {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly open: TaskEditorProperty | null
  readonly timeZone: string
  readonly onClose: () => void
}

/** The property dialogs; reminders and recurrence live in the due sheet. */
export function TaskEditorSheets({
  form,
  open,
  timeZone,
  onClose,
}: TaskEditorSheetsProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  return (
    <>
      {open === TaskEditorProperty.DUE ? (
        <TaskDueSheet
          value={dueValueOf(form.values)}
          reminders={form.values.reminders}
          recurrence={form.values.recurrence}
          timeZone={timeZone}
          fieldErrors={{
            due: dueFieldError(t, form.errors),
            reminders: fieldErrorText(t, form.errors.reminders),
            recurrence: fieldErrorText(t, form.errors.recurrence),
          }}
          onClose={onClose}
          onConfirm={(result) => {
            form.setValues({
              ...form.values,
              ...dueScheduleFields(result.value),
              reminders: [...result.reminders],
              recurrence: result.recurrence,
            })
            onClose()
          }}
        />
      ) : null}
      <EditorSheet form={form} open={open} isPhone={isPhone} onClose={onClose} />
    </>
  )
}
