import { Alert, Button, Group, Stack, Text } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_LIST_REQUEST_NAME_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { InlineNameForm } from '../../../shared/ui'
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
    <Stack gap="sm">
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
      <InlineNameForm
        label={t('tasks.nameLabel', { max: TASK_LIST_REQUEST_NAME_MAX_LENGTH })}
        placeholder={t('tasks.namePlaceholder')}
        value={model.form.values.name}
        maxLength={TASK_LIST_REQUEST_NAME_MAX_LENGTH}
        error={fieldErrorText(t, model.form.errors.name)}
        action={{
          label: model.isEditing ? t('tasks.save') : t('tasks.create'),
          loading: model.submitting,
          disabled: !model.canSubmit,
        }}
        onChange={(value) => {
          model.form.setFieldValue('name', value)
        }}
        onSubmit={model.submit}
      />
    </Stack>
  )
}
