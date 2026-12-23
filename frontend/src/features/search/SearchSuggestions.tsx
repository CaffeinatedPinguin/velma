import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchTagCatalog } from './api/search.queries'
import { activeTagToken, filterTagSuggestions, replaceTagToken } from './model'
import { TagColorBar } from './TagResults'
import styles from './search.module.css'

interface SearchSuggestionsProps {
  readonly query: string
  readonly onPick: (value: string) => void
}

export function SearchSuggestions({ query, onPick }: SearchSuggestionsProps): ReactElement | null {
  const { t } = useTranslation()
  const token = activeTagToken(query)
  const catalog = useSearchTagCatalog(token !== null)

  if (token === null) {
    return null
  }

  const suggestions = filterTagSuggestions(catalog.data ?? [], token.prefix)

  if (suggestions.length === 0) {
    return null
  }

  return (
    <ul className={styles.suggestions} aria-label={t('search.suggestions')}>
      {suggestions.map((tag) => (
        <li key={tag.id}>
          <button
            type="button"
            className={styles.suggestion}
            onClick={() => {
              onPick(replaceTagToken(query, token, tag.name))
            }}
          >
            <TagColorBar color={tag.color} />
            <span>{tag.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
