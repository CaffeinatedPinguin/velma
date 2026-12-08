import { Card, Title } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import styles from './sectionCard.module.css'

interface SectionCardProps {
  readonly heading: string
  readonly children: ReactNode
}

// A titled card used by settings sections; the heading comes from i18n, never
// from the theme (ADR 0009). Its content is built from rows, blocks and a footer.
export function SectionCard({ heading, children }: SectionCardProps): ReactElement {
  return (
    <Card withBorder padding={0} className={styles.card}>
      <Title order={2} size="h3" className={styles.heading}>
        {heading}
      </Title>
      {children}
    </Card>
  )
}

interface SettingRowProps {
  /** The visible label; the control carries the same accessible name itself. */
  readonly label: string
  readonly children: ReactNode
}

/** One setting: the label on the left, the control on the right (stacked on a phone). */
export function SettingRow({ label, children }: SettingRowProps): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <div className={styles.control}>{children}</div>
    </div>
  )
}

/** Free content of a section: a message, an alert or a loading line. */
export function SectionBlock({ children }: { readonly children: ReactNode }): ReactElement {
  return <div className={styles.block}>{children}</div>
}

/** The action row at the bottom of a section. */
export function SectionFooter({ children }: { readonly children: ReactNode }): ReactElement {
  return <div className={styles.footer}>{children}</div>
}
