import { Alert, Button, Group, Text, Textarea, TextInput, Title } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { IconArrowLeft, IconTrash, IconX } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM, TooltipActionIcon } from '../../../shared/ui'
import { AllProperties } from './AllPropertiesSheet'
import { errorMessages, fieldErrorText } from './taskEditorErrors'
import type { TaskEditorProperty, TaskEditorValues } from './taskEditorModel'
import { TaskEditorProperties } from './TaskEditorProperties'
import type { TaskEditorModel } from './useTaskEditor'
import styles from './taskEditor.module.css'

const ITEM_ICON_SIZE = '1rem'
const FORM_TITLE_ORDER = 3

interface EditorHeaderProps {
  readonly title: string
  readonly isPhone: boolean
  readonly onClose: () => void
  readonly onDelete: () => void
}

function PhoneHeader({
  onClose,
  onDelete,
}: Omit<EditorHeaderProps, 'title' | 'isPhone'>): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.phoneHeader}>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={t('tasks.editor.back')}
        onClick={onClose}
      >
        <IconArrowLeft size={ITEM_ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
      <span className={styles.phoneTitle}>{t('tasks.editor.phoneTitle')}</span>
      <TooltipActionIcon
        variant="subtle"
        color="red"
        size={TOUCH_TARGET_REM}
        label={t('tasks.editor.delete')}
        onClick={onDelete}
      >
        <IconTrash size={ITEM_ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}

function DesktopHeader({
  title,
  onClose,
}: Omit<EditorHeaderProps, 'isPhone' | 'onDelete'>): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.header}>
      <Title order={FORM_TITLE_ORDER} className={styles.headerTitle}>
        {title}
      </Title>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        label={t('tasks.editor.close')}
        onClick={onClose}
      >
        <IconX size={ITEM_ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}

function EditorHeader({ title, isPhone, onClose, onDelete }: EditorHeaderProps): ReactElement {
  if (isPhone) {
    return <PhoneHeader onClose={onClose} onDelete={onDelete} />
  }
  return <DesktopHeader title={title} onClose={onClose} />
}

interface EditorFooterProps {
  readonly isPhone: boolean
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly onCancel: () => void
  readonly onDelete: () => void
}

function EditorFooter({
  isPhone,
  submitting,
  canSubmit,
  onCancel,
  onDelete,
}: EditorFooterProps): ReactElement {
  const { t } = useTranslation()
  const saveLabel = isPhone ? 'tasks.editor.saveChanges' : 'tasks.editor.save'
  return (
    <div className={styles.footer}>
      {isPhone ? null : (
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
  readonly today: string
  readonly isPhone: boolean
  readonly onOpen: (property: TaskEditorProperty) => void
  readonly onDelete: () => void
}

function EditorFields({
  form,
}: {
  readonly form: UseFormReturnType<TaskEditorValues>
}): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <TextInput
        {...form.getInputProps('title')}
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
  onOpen,
}: {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly today: string
  readonly onOpen: (property: TaskEditorProperty) => void
}): ReactElement {
  return (
    <>
      <TaskEditorProperties
        values={form.values}
        errors={form.errors}
        today={today}
        onOpen={onOpen}
      />
      <AllProperties form={form} today={today} onOpen={onOpen} />
    </>
  )
}

function EditorForm({ model, today, isPhone, onOpen, onDelete }: EditorFormProps): ReactElement {
  const { form } = model
  return (
    <form className={styles.body} onSubmit={model.submit} noValidate>
      <div className={styles.scroll}>
        <EditorFields form={form} />
        {isPhone ? <PhoneProperties form={form} today={today} onOpen={onOpen} /> : null}
      </div>
      {isPhone ? null : (
        <TaskEditorProperties
          values={form.values}
          errors={form.errors}
          today={today}
          onOpen={onOpen}
        />
      )}
      <EditorAlerts model={model} />
      <EditorFooter
        isPhone={isPhone}
        submitting={model.submitting}
        canSubmit={model.canSubmit}
        onCancel={model.requestClose}
        onDelete={onDelete}
      />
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
  readonly isPhone: boolean
  readonly today: string
  readonly onOpen: (property: TaskEditorProperty) => void
}

/** The desktop inspector and the phone page; both share the one draft. */
export function TaskEditorSurface({
  model,
  isPhone,
  today,
  onOpen,
}: TaskEditorSurfaceProps): ReactElement {
  const { t } = useTranslation()
  return (
    <section
      className={styles.editor}
      aria-label={isPhone ? t('tasks.editor.phoneTitle') : t('tasks.editor.title')}
    >
      <EditorHeader
        title={t('tasks.editor.title')}
        isPhone={isPhone}
        onClose={model.requestClose}
        onDelete={model.requestDelete}
      />
      <EditorForm
        model={model}
        today={today}
        isPhone={isPhone}
        onOpen={onOpen}
        onDelete={model.requestDelete}
      />
    </section>
  )
}
