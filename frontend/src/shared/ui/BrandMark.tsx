import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './brand.module.css'

/** The product logo and name (shell and login mockups). */
export function BrandMark({ large = false }: { readonly large?: boolean }): ReactElement {
  const { t } = useTranslation()
  const name = t('common.appName')

  return (
    <span className={styles.brand} data-large={large || undefined}>
      <span className={styles.logo} aria-hidden title={name}>
        {name.charAt(0)}
      </span>
      <span>{name}</span>
    </span>
  )
}
