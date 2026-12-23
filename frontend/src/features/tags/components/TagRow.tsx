import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../shared/api/generated/types'
import { tagColorToken } from '../model'
import type { TagRowActions } from '../model'
import styles from '../tags.module.css'
import { TagMenu } from './TagMenu'

interface TagRowProps {
  readonly tag: TagResponse
  readonly isPhone: boolean
  readonly actions: TagRowActions
}

export function TagRow({ tag, isPhone, actions }: TagRowProps): ReactElement {
  const { t } = useTranslation()

  return (
    <li className={styles.row} data-phone={isPhone || undefined}>
      {tag.color === null || tag.color === undefined ? null : (
        <span
          className={styles.bar}
          style={{ background: tagColorToken(tag.color) }}
          data-color={tag.color}
          aria-hidden
        />
      )}
      <span className={styles.name}>{tag.name}</span>
      <span className={styles.count}>
        {isPhone ? tag.usageCount : t('tags.usageCount', { count: tag.usageCount })}
      </span>
      <TagMenu tag={tag} isPhone={isPhone} actions={actions} />
    </li>
  )
}
