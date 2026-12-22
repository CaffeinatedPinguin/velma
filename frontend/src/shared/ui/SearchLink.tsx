import { IconSearch } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import styles from './page.module.css'

interface SearchLinkProps {
  readonly label: string
  /** The scope the search starts in, as its address carries it. */
  readonly search: {
    readonly listId?: string
    readonly inbox?: '1'
    readonly module?: 'tasks'
    readonly taskListId?: string
  }
}

/** The phone entry to the search screen; the desktop has the field in its top bar. */
export function SearchLink({ label, search }: SearchLinkProps): ReactElement {
  return (
    <Link
      to="/search"
      search={search}
      className={styles.searchLink}
      aria-label={label}
      title={label}
    >
      <IconSearch size="1.25rem" aria-hidden />
    </Link>
  )
}
