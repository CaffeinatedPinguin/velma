import { Alert, Button, Group, Text, Textarea, TextInput } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import type { ReactElement, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { AllProperties } from './AllPropertiesSheet'
import { errorMessages, fieldErrorText } from './taskEditorErrors'
import { EditorHeader } from './TaskEditorHeader'
import type { TaskEditorProperty, TaskEditorValues } from './taskEditorModel'
import { TaskAttachments } from './TaskAttachments'
import { TaskEditorProperties } from './TaskEditorProperties'
import type { TaskEditorModel } from './useTaskEditor'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { inspectorStyles as styles } from '../../../shared/ui'

function saveLabelOf(isPhone: boolean, create: boolean): string {
  if (create) {
    return 'tasks.editor.create'
  }

  return isPhone ? 'tasks.editor.saveChanges' : 'tasks.editor.save'
}

interface EditorFooterProps {
  readonly isPhone: boolean
  readonly create: boolean
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly onCancel: () => void
  readonly onDelete: () => void
}

function EditorFooter({
  isPhone,
  create,
  submitting,
  canSubmit,
  onCancel,
  onDelete,
}: EditorFooterProps): ReactElement {
  const { t } = useTranslation()
  const saveLabel = saveLabelOf(isPhone, create)

  return (
    <div className={styles.footer}>
      {isPhone || create ? null : (
        <Button variant="subtle" color="red" onClick={onDelete}>
          {t('tasks.editor.delete')}
        </Button>
      )}
      <div className={styles.footerActions}>
        <Button variant="default" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={submitting} disabled={!canSubmit}>
          {t(saveLabel)}
        </Button>
      </div>
    </div>
  )
}

interface EditorFormProps {
  readonly model: TaskEditorModel
  readonly task: TaskResponse
  readonly today: string
  readonly isPhone: boolean
  readonly create: boolean
  readonly columnVisible: boolean
  readonly onOpen: (property: TaskEditorProperty) => void
  readonly onDelete: () => void
}

function EditorFields({
  form,
  autoFocus,
}: {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly autoFocus: boolean
}): ReactElement {
  const { t } = useTranslation()
  const titleInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) {
      titleInput.current?.focus()
    }
  }, [autoFocus])

  return (
    <>
      <TextInput
        {...form.getInputProps('title')}
        ref={titleInput}
        className={styles.titleInput}
        aria-label={t('tasks.editor.titleLabel')}
        placeholder={t('tasks.editor.titleLabel')}
        autoComplete="off"
        error={fieldErrorText(t, form.errors.title)}
      />
      <Textarea
        {...form.getInputProps('description')}
        className={styles.descriptionInput}
        aria-label={t('tasks.editor.descriptionLabel')}
        placeholder={t('tasks.editor.descriptionPlaceholder')}
        error={fieldErrorText(t, form.errors.description)}
      />
    </>
  )
}

function PhoneProperties({
  form,
  today,
  columnVisible,
  onOpen,
}: {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly today: string
  readonly columnVisible: boolean
  readonly onOpen: (property: TaskEditorProperty) => void
}): ReactElement {
  return (
    <>
      <TaskEditorProperties
        values={form.values}
        errors={form.errors}
        today={today}
        columnVisible={columnVisible}
        onOpen={onOpen}
      />
      <AllProperties form={form} today={today} columnVisible={columnVisible} onOpen={onOpen} />
    </>
  )
}

function DesktopProperties({
  form,
  today,
  columnVisible,
  onOpen,
}: {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly today: string
  readonly columnVisible: boolean
  readonly onOpen: (property: TaskEditorProperty) => void
}): ReactElement {
  return (
    <TaskEditorProperties
      values={form.values}
      errors={form.errors}
      today={today}
      columnVisible={columnVisible}
      onOpen={onOpen}
    />
  )
}

function FormFooter({
  model,
  isPhone,
  create,
  onDelete,
}: Pick<EditorFormProps, 'model' | 'isPhone' | 'create' | 'onDelete'>): ReactElement {
  return (
    <EditorFooter
      isPhone={isPhone}
      create={create}
      submitting={model.submitting}
      canSubmit={model.canSubmit}
      onCancel={model.requestClose}
      onDelete={onDelete}
    />
  )
}

function EditorForm({
  model,
  task,
  today,
  isPhone,
  create,
  columnVisible,
  onOpen,
  onDelete,
}: EditorFormProps): ReactElement {
  const { form } = model

  return (
    <form className={styles.body} onSubmit={model.submit} noValidate>
      <div className={styles.scroll}>
        <EditorFields form={form} autoFocus={create} />
        {isPhone ? (
          <PhoneProperties
            form={form}
            today={today}
            columnVisible={columnVisible}
            onOpen={onOpen}
          />
        ) : null}
        {/* A new task has no id yet, so it has nothing to attach to. */}
        {create ? null : <TaskAttachments key={task.id} task={task} />}
      </div>
      {isPhone ? null : (
        <DesktopProperties
          form={form}
          today={today}
          columnVisible={columnVisible}
          onOpen={onOpen}
        />
      )}
      <EditorAlerts model={model} />
      <FormFooter model={model} isPhone={isPhone} create={create} onDelete={onDelete} />
    </form>
  )
}

function EditorAlerts({ model }: { readonly model: TaskEditorModel }): ReactElement {
  const { t } = useTranslation()
  const messages = errorMessages(t, model.form.errors)

  return (
    <>
      {messages.length === 0 ? null : (
        <div className={styles.errors}>
          {messages.map((message) => (
            <Text key={message} size="sm" c="red">
              {message}
            </Text>
          ))}
        </div>
      )}
      {model.saveError === null ? null : (
        <div className={styles.errors}>
          <Alert color="red">
            <Group justify="space-between" gap="sm">
              <Text size="sm">{model.saveError}</Text>
              <Button variant="default" onClick={model.retry}>
                {t('tasks.retry')}
              </Button>
            </Group>
          </Alert>
        </div>
      )}
    </>
  )
}

export interface TaskEditorSurfaceProps {
  readonly model: TaskEditorModel
  readonly task: TaskResponse
  readonly create: boolean
  readonly isPhone: boolean
  readonly today: string
  readonly columnVisible: boolean
  /** The id and age of an edited task; a new task has none. */
  readonly meta?: ReactNode
  readonly onOpen: (property: TaskEditorProperty) => void
}

/** The desktop inspector and the phone page; both share the one draft. */
export function TaskEditorSurface({
  model,
  task,
  create,
  isPhone,
  today,
  columnVisible,
  meta,
  onOpen,
}: TaskEditorSurfaceProps): ReactElement {
  const { t } = useTranslation()
  const titleKey = create ? 'tasks.editor.createTitle' : 'tasks.editor.title'
  const phoneTitleKey = create ? 'tasks.editor.createTitle' : 'tasks.editor.phoneTitle'
  const title = t(isPhone ? phoneTitleKey : titleKey)

  return (
    <section className={styles.editor} aria-label={title}>
      <EditorHeader
        title={title}
        isPhone={isPhone}
        create={create}
        meta={meta}
        onClose={model.requestClose}
        onDelete={model.requestDelete}
      />
      {isPhone ? meta : null}
      <EditorForm
        model={model}
        task={task}
        today={today}
        isPhone={isPhone}
        create={create}
        columnVisible={columnVisible}
        onOpen={onOpen}
        onDelete={model.requestDelete}
      />
    </section>
  )
}
