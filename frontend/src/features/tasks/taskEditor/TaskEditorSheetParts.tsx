import { Radio, Text } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import type { ReactElement, ReactNode } from 'react'
import { ROW_CLASS_NAMES } from './sheetRowClassNames'
import type { TaskEditorValues } from './taskEditorModel'
import styles from './taskEditor.module.css'

export interface SheetOption {
  readonly value: string
  readonly label: ReactNode
}

export interface FormSheetProps {
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly onClose: () => void
  readonly isPhone: boolean
}

export function SheetError({
  message,
}: {
  readonly message: string | undefined
}): ReactElement | null {
  if (message === undefined) {
    return null
  }

  return (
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

/** The phone rows: the options sit in the sheet itself, never in a floating list. */
export function RadioRows({ options, selected, onSelect }: RadioRowsProps): ReactElement {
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
