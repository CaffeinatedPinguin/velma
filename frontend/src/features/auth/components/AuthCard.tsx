import { Text } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BrandMark } from '../../../shared/ui'
import styles from './auth.module.css'

/** The login and logged-out frame: brand, then the content, on a dotted page. */
export function AuthCard({ children }: { readonly children: ReactNode }): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.stage}>
      <div className={styles.card}>
        <div>
          <BrandMark large />
          <Text c="dimmed" size="sm" mt="xs">
            {t('common.tagline')}
          </Text>
        </div>
        {children}
      </div>
    </div>
  )
}
