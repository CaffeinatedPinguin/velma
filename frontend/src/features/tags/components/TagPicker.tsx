import { MultiSelect } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useTags } from '../api/tags.queries'

interface TagPickerProps {
  readonly value: readonly string[]
  readonly onChange: (value: string[]) => void
  readonly label?: string
  readonly placeholder?: string
  readonly error?: ReactNode
  readonly disabled?: boolean
}

/**
 * The shared tag selector for future note, task and payment editors. The value
 * is a list of tag ids and the caller owns it; the catalog comes from the same
 * query as the Tags screen, so a rename shows up here as well.
 */
export function TagPicker({
  value,
  onChange,
  label,
  placeholder,
  error,
  disabled,
}: TagPickerProps): ReactElement {
  const { t } = useTranslation()
  const tags = useTags()
  const data = (tags.data ?? []).map((tag) => ({ value: tag.id, label: tag.name }))

  return (
    <MultiSelect
      label={label ?? t('tags.picker.label')}
      placeholder={placeholder ?? t('tags.picker.placeholder')}
      nothingFoundMessage={t('tags.picker.nothingFound')}
      data={data}
      value={[...value]}
      onChange={onChange}
      error={error}
      disabled={disabled ?? tags.isPending}
      searchable
      clearable
    />
  )
}
