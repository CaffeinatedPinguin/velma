import { IconSearch, IconX } from '@tabler/icons-react'
import type { KeyboardEvent, ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './search.module.css'

const SEARCH_ICON_SIZE = '1rem'

interface SearchInputProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly onEnter: () => void
  readonly onEscape: () => void
  readonly onClear: () => void
}

function handleKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  onEnter: () => void,
  onEscape: () => void,
): void {
  if (event.key === 'Enter') {
    event.preventDefault()
    onEnter()
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    onEscape()
  }
}

function ClearButton({ onClear }: { readonly onClear: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label={t('search.clear')}
      onClick={onClear}
    >
      <IconX size={SEARCH_ICON_SIZE} aria-hidden />
    </button>
  )
}

export function SearchInput({
  value,
  onChange,
  onEnter,
  onEscape,
  onClear,
}: SearchInputProps): ReactElement {
  const { t } = useTranslation()
  const label = t('search.label')

  return (
    <div className={styles.searchField}>
      <IconSearch className={styles.icon} aria-hidden />
      <input
        type="search"
        name="q"
        className={styles.input}
        value={value}
        placeholder={label}
        aria-label={label}
        onChange={(event) => {
          onChange(event.currentTarget.value)
        }}
        onKeyDown={(event) => {
          handleKeyDown(event, onEnter, onEscape)
        }}
      />
      {value === '' ? null : <ClearButton onClear={onClear} />}
    </div>
  )
}
