import { Tabs, VisuallyHidden } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './inspectorTabs.module.css'

export interface InspectorTab {
  readonly value: string
  readonly label: string
  /** A number after the label, such as the tags or reminders in the tab. */
  readonly count?: number
  /** Marks the tab red with an icon and a hidden sentence; the fields stay mounted. */
  readonly hasError?: boolean
  readonly panel: ReactNode
}

interface InspectorTabsProps {
  /** The accessible name of the tab list. */
  readonly label: string
  readonly tabs: readonly InspectorTab[]
  readonly value: string
  readonly onChange: (value: string) => void
}

function TabLabel({ tab }: { readonly tab: InspectorTab }): ReactElement {
  const { t } = useTranslation()

  return (
    <span className={styles.tabLabel}>
      {tab.hasError === true ? <IconAlertCircle size="1rem" aria-hidden /> : null}
      {tab.label}
      {tab.count === undefined ? null : <span className={styles.count}>{tab.count}</span>}
      {tab.hasError === true ? <VisuallyHidden>{t('common.tabHasErrors')}</VisuallyHidden> : null}
    </span>
  )
}

/**
 * The tabs of an inspector or an editor page. Every panel stays mounted, so a
 * field with an error in a hidden tab keeps its value and its message; the
 * caller opens the first tab with `hasError` when saving fails.
 */
export function InspectorTabs({ label, tabs, value, onChange }: InspectorTabsProps): ReactElement {
  return (
    <Tabs
      value={value}
      onChange={(next) => {
        if (next !== null) {
          onChange(next)
        }
      }}
      keepMounted
    >
      <Tabs.List aria-label={label} className={styles.list}>
        {tabs.map((tab) => (
          <Tabs.Tab
            key={tab.value}
            value={tab.value}
            className={styles.tab}
            data-error={tab.hasError === true ? true : undefined}
          >
            <TabLabel tab={tab} />
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel key={tab.value} value={tab.value} className={styles.panel}>
          {tab.panel}
        </Tabs.Panel>
      ))}
    </Tabs>
  )
}
