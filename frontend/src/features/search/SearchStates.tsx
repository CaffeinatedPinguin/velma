import { Alert, Button, Skeleton } from '@mantine/core'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiException } from '../../shared/api'
import { ErrorCode } from '../../shared/api/generated/enums'
import type { SearchResponse } from '../../shared/api/generated/types'
import {
  isEmptySearchQuery,
  isSearchQueryTooLong,
  isTaskScope,
  SEARCH_QUERY_MAX_LENGTH,
  visibleResults,
} from './model'
import type { SearchScope } from './model'
import { NoteSearchResults, TaskSearchResults } from './SearchResults'
import styles from './search.module.css'

const SKELETON_ROW_COUNT = 5
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => index)

export function SearchLoading(): ReactElement {
  return (
    <ul className={styles.list} aria-busy="true">
      {SKELETON_ROWS.map((row) => (
        <li key={row} className={styles.skeletonRow}>
          <Skeleton height="1rem" width="60%" />
        </li>
      ))}
    </ul>
  )
}

function isInvalidQueryError(error: Error): boolean {
  return error instanceof ApiException && error.code === ErrorCode.SEARCH_QUERY_INVALID
}

interface SearchErrorProps {
  readonly error: Error
  readonly onRetry: () => void
}

export function SearchError({ error, onRetry }: SearchErrorProps): ReactElement {
  const { t } = useTranslation()

  if (isInvalidQueryError(error)) {
    return (
      <Alert color="red" title={t('error.search_query_invalid')}>
        {t('search.tooLong', { max: SEARCH_QUERY_MAX_LENGTH })}
      </Alert>
    )
  }

  return (
    <Alert color="red" title={t('search.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('common.tryAgain')}
      </Button>
    </Alert>
  )
}

interface SearchBodyProps {
  readonly query: string
  readonly scope: SearchScope
  readonly timeZone: string
  readonly result: UseQueryResult<SearchResponse>
}

export function SearchBody({ query, scope, timeZone, result }: SearchBodyProps): ReactElement {
  const { t } = useTranslation()

  if (isSearchQueryTooLong(query)) {
    return (
      <Alert color="red" title={t('error.search_query_invalid')}>
        {t('search.tooLong', { max: SEARCH_QUERY_MAX_LENGTH })}
      </Alert>
    )
  }

  if (isEmptySearchQuery(query)) {
    return (
      <p className={styles.empty}>{t(isTaskScope(scope) ? 'search.emptyTasks' : 'search.empty')}</p>
    )
  }

  if (result.isPending) {
    return <SearchLoading />
  }

  if (result.isError) {
    return (
      <SearchError
        error={result.error}
        onRetry={() => {
          void result.refetch()
        }}
      />
    )
  }

  const data = visibleResults(result.data, scope)

  if (Object.values(data).every((section) => section.length === 0)) {
    return <p className={styles.empty}>{t('search.noResults', { query })}</p>
  }

  return isTaskScope(scope) ? (
    <TaskSearchResults data={data} scope={scope} timeZone={timeZone} />
  ) : (
    <NoteSearchResults data={data} />
  )
}
