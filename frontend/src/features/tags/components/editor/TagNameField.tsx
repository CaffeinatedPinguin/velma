import { TextInput } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import type { TFunction } from 'i18next'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TAG_REQUEST_NAME_MAX_LENGTH } from '../../../../shared/api/generated/limits'
import type { TagFormValues } from '../../model'

function fieldErrorText(t: TFunction, error: ReactNode): string | undefined {
  if (typeof error !== 'string') {
    return undefined
  }

  return t(`tags.error.${error}`, {
    defaultValue: t('tags.error.tag_name_invalid'),
    max: TAG_REQUEST_NAME_MAX_LENGTH,
  })
}

interface TagNameFieldProps {
  readonly form: UseFormReturnType<TagFormValues>
}

export function TagNameField({ form }: TagNameFieldProps): ReactElement {
  const { t } = useTranslation()

  return (
    <TextInput
      {...form.getInputProps('name')}
      label={t('tags.nameLabel', { max: TAG_REQUEST_NAME_MAX_LENGTH })}
      error={fieldErrorText(t, form.errors.name)}
      autoComplete="off"
    />
  )
}
