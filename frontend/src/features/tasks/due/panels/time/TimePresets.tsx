import { Button, SimpleGrid } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import type { ReactElement } from 'react'

const TIME_PRESETS = ['09:00', '12:00', '18:00', '21:00'] as const

interface TimePresetsProps {
  readonly startTime: string | null
  readonly onPreset: (time: string) => void
}

/** The mockup's quick hours; the chosen one is marked for assistive technology. */
export function TimePresets({ startTime, onPreset }: TimePresetsProps): ReactElement {
  return (
    <SimpleGrid cols={4} spacing="xs">
      {TIME_PRESETS.map((time) => {
        const selected = startTime === time
        return (
          <Button
            key={time}
            variant={selected ? 'light' : 'default'}
            aria-pressed={selected}
            leftSection={selected ? <IconCheck size="1rem" aria-hidden /> : undefined}
            onClick={() => {
              onPreset(time)
            }}
          >
            {time}
          </Button>
        )
      })}
    </SimpleGrid>
  )
}
