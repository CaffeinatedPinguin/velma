import { Button, Text, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_CREATE_REQUEST_TITLE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import styles from '../screens.module.css'
import type { QuickAddModel } from '../today/useQuickAdd'

interface QuickAddFormProps {
  readonly add: QuickAddModel
  readonly label: string
  readonly placeholder: string
  readonly errorText: string
}

function QuickAddFailure({
  add,
  errorText,
}: Pick<QuickAddFormProps, 'add' | 'errorText'>): ReactElement | null {
  const { t } = useTranslation()
  const { failed } = add
  if (failed === undefined) {
    return null
  }
  return (
    <Text size="sm" c="red">
      {errorText}{' '}
      <Button
        variant="subtle"
        size="compact-sm"
        onClick={() => {
          add.retry(failed)
        }}
      >
        {t('tasks.retry')}
      </Button>
    </Text>
  )
}

/** The quick add of the mockup: a title field and "Dodaj"; screens differ only in texts. */
export function QuickAddForm({
  add,
  label,
  placeholder,
  errorText,
}: QuickAddFormProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <form className={styles.quickAdd} onSubmit={add.submit}>
        <TextInput
          className={styles.quickInput}
          value={add.title}
          maxLength={TASK_CREATE_REQUEST_TITLE_MAX_LENGTH}
          aria-label={label}
          placeholder={placeholder}
          onChange={(event) => {
            add.onChange(event.currentTarget.value)
          }}
        />
        <Button
          type="submit"
          variant="default"
          className={styles.quickSubmit}
          loading={add.pending}
          disabled={add.title.trim() === ''}
        >
          {t('tasks.today.add')}
        </Button>
      </form>
      <QuickAddFailure add={add} errorText={errorText} />
    </>
  )
}
