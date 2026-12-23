import { Button, Text, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { QuickAddModel } from './quickAdd'
import styles from './page.module.css'

interface QuickAddFormProps<Request> {
  readonly add: QuickAddModel<Request>
  readonly label: string
  readonly placeholder: string
  readonly errorText: string
  readonly maxLength: number
  readonly retryLabel: string
}

function QuickAddFailure<Request>({
  add,
  errorText,
  retryLabel,
}: Pick<QuickAddFormProps<Request>, 'add' | 'errorText' | 'retryLabel'>): ReactElement | null {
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
        {retryLabel}
      </Button>
    </Text>
  )
}

/** The quick add of the mockup: one field and "Dodaj"; screens differ only in texts. */
export function QuickAddForm<Request>({
  add,
  label,
  placeholder,
  errorText,
  maxLength,
  retryLabel,
}: QuickAddFormProps<Request>): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <form className={styles.quickAdd} onSubmit={add.submit}>
        <TextInput
          className={styles.quickInput}
          value={add.title}
          maxLength={maxLength}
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
          {t('common.add')}
        </Button>
      </form>
      <QuickAddFailure add={add} errorText={errorText} retryLabel={retryLabel} />
    </>
  )
}
