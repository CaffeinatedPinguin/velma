import { Button, Group } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { activePreset, DUE_PRESETS } from '../duePreset'
import type { DuePreset } from '../duePreset'
import type { DueDraft } from '../dueSchedule'
import styles from '../../due.module.css'

interface DuePresetsProps {
  readonly draft: DueDraft
  readonly today: string
  readonly onPreset: (preset: DuePreset) => void
}

// `size="sm"` is 44 px on touch: base.css maps the desktop control token to the
// touch token under the mobile/coarse-pointer media query (ADR 0009).
export function DuePresets({ draft, today, onPreset }: DuePresetsProps): ReactElement {
  const { t } = useTranslation()
  const active = activePreset(draft, today)

  return (
    <Group gap="xs" wrap="wrap" className={styles.presets}>
      {DUE_PRESETS.map((preset) => (
        <Button
          key={preset}
          variant={preset === active ? 'light' : 'default'}
          size="sm"
          aria-pressed={preset === active}
          data-active={preset === active ? true : undefined}
          className={styles.preset}
          onClick={() => {
            onPreset(preset)
          }}
        >
          {t(`tasks.due.preset.${preset}`)}
        </Button>
      ))}
    </Group>
  )
}
