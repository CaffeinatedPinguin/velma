import { Alert, Button, Group, Text, TextInput } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_LIST_REQUEST_NAME_MAX_LENGTH } from '../../../shared/api/generated/limits'
import styles from '../tasks.module.css'
import type { TaskListEditorModel } from './useTaskListEditor'

function fieldErrorText(t: TFunction, error: ReactNode): string | undefined {
  if (typeof error !== 'string') {
    return undefined
  }
  return t(`tasks.error.${error}`, {
    defaultValue: t('tasks.error.task_list_name_invalid'),
    max: TASK_LIST_REQUEST_NAME_MAX_LENGTH,
  })
}

interface TaskListEditorFormProps {
  readonly model: TaskListEditorModel
}

export function TaskListEditorForm({ model }: TaskListEditorFormProps): ReactElement {
  const { t } = useTranslation()
  return (
    <form className={styles.form} onSubmit={model.submit}>
      {model.saveError === null ? null : (
        <Alert color="red">
          <Group justify="space-between" gap="sm">
            <Text size="sm">{model.saveError}</Text>
            <Button variant="default" onClick={model.retry}>
              {t('tasks.retry')}
            </Button>
          </Group>
        </Alert>
      )}
      <TextInput
        {...model.form.getInputProps('name')}
        label={t('tasks.nameLabel', { max: TASK_LIST_REQUEST_NAME_MAX_LENGTH })}
        error={fieldErrorText(t, model.form.errors.name)}
        autoComplete="off"
      />
      <div className={styles.footer}>
        <Button variant="default" onClick={model.requestClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={model.submitting} disabled={!model.canSubmit}>
          {model.isEditing ? t('tasks.save') : t('tasks.create')}
        </Button>
      </div>
    </form>
  )
}
