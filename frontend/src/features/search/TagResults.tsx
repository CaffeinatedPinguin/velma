import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import type { SearchTagResponse } from '../../shared/api/generated/types'
import { tagColorToken } from '../tags'
import styles from './search.module.css'

export function TagColorBar({
  color,
}: {
  readonly color: SearchTagResponse['color']
}): ReactElement | null {
  return color === null || color === undefined ? null : (
    <span className={styles.tagBar} style={{ background: tagColorToken(color) }} aria-hidden />
  )
}

/** The found tags as small labels; the number is how often a tag is used. */
export function TagResults({
  tags,
}: {
  readonly tags: readonly SearchTagResponse[]
}): ReactElement[] {
  return tags.map((tag) => (
    <li key={tag.id}>
      <Link to="/tags" className={styles.tagResult}>
        <span className={styles.tagLabel}>
          <TagColorBar color={tag.color} />
          <span className={styles.tagName}>{tag.name}</span>
          <span className={styles.tagUsage}>{tag.usageCount}</span>
        </span>
      </Link>
    </li>
  ))
}
