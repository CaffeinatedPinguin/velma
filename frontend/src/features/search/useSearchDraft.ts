import { useDebouncedValue } from '@mantine/hooks'
import { useEffect, useRef, useState } from 'react'
import { SEARCH_DEBOUNCE_MS } from './model'

export interface SearchDraft {
  readonly value: string
  readonly change: (value: string) => void
  readonly commit: (value: string) => void
}

export function useSearchDraft(urlValue: string, onCommit: (value: string) => void): SearchDraft {
  const [value, setValue] = useState(urlValue)
  const [lastUrlValue, setLastUrlValue] = useState(urlValue)

  if (urlValue !== lastUrlValue) {
    setLastUrlValue(urlValue)
    setValue(urlValue)
  }

  const commitRef = useRef(onCommit)

  useEffect(() => {
    commitRef.current = onCommit
  }, [onCommit])
  const [debounced] = useDebouncedValue(value, SEARCH_DEBOUNCE_MS)

  useEffect(() => {
    if (debounced === value && debounced !== urlValue) {
      commitRef.current(debounced)
    }
  }, [debounced, value, urlValue])
  const change = (next: string): void => {
    setValue(next)
  }
  const commit = (next: string): void => {
    setValue(next)
    commitRef.current(next)
  }

  return { value, change, commit }
}
