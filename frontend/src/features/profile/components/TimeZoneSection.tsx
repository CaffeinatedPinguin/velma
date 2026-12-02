import { Box, Button, Group, Paper, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import type { KeyboardEvent, ReactElement } from 'react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../model'
import type { TimeZoneSectionProps } from '../model'

const SUPPORTED_TIME_ZONES = Intl.supportedValuesOf('timeZone')
const MAX_OPTIONS = 50

function matchingZones(query: string): readonly string[] {
  const normalised = query.trim().toLowerCase()
  if (normalised === '') {
    return SUPPORTED_TIME_ZONES.slice(0, MAX_OPTIONS)
  }
  const matches = SUPPORTED_TIME_ZONES.filter((zone) => zone.toLowerCase().includes(normalised))
  return matches.slice(0, MAX_OPTIONS)
}

interface SearchFieldProps {
  readonly query: string
  readonly error?: string | undefined
  readonly onQueryChange: (query: string) => void
  readonly onFocus: () => void
  readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
}

function SearchField(props: SearchFieldProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TextInput
      label={t('profile.timeZone.label')}
      value={props.query}
      error={props.error}
      aria-invalid={props.error !== undefined}
      autoComplete="off"
      onChange={(event) => {
        props.onQueryChange(event.currentTarget.value)
      }}
      onFocus={props.onFocus}
      onKeyDown={props.onKeyDown}
    />
  )
}

interface ZoneOptionsProps {
  readonly zones: readonly string[]
  readonly value: string
  readonly onPick: (zone: string) => void
}

function ZoneOptions({ zones, value, onPick }: ZoneOptionsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Paper withBorder role="listbox" aria-label={t('profile.timeZone.results')}>
      <Stack gap={0}>
        {zones.map((zone) => (
          <UnstyledButton
            key={zone}
            role="option"
            aria-selected={zone === value}
            onClick={() => {
              onPick(zone)
            }}
            style={{ minHeight: TOUCH_TARGET_REM, paddingInline: '0.5rem' }}
          >
            {zone}
          </UnstyledButton>
        ))}
      </Stack>
    </Paper>
  )
}

interface TimeZonePickerProps {
  readonly value: string
  readonly error?: string | undefined
  readonly onSelect: (zone: string) => void
}

function TimeZonePicker({ value, error, onSelect }: TimeZonePickerProps): ReactElement {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const zones = useMemo(() => matchingZones(query), [query])

  function pick(zone: string): void {
    setQuery(zone)
    setOpen(false)
    onSelect(zone)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    const first = zones[0]
    if (event.key === 'Enter' && first !== undefined) {
      event.preventDefault()
      pick(first)
    }
    if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <Box>
      <SearchField
        query={query}
        error={error}
        onQueryChange={(next) => {
          setQuery(next)
          setOpen(true)
        }}
        onFocus={() => {
          setOpen(true)
        }}
        onKeyDown={handleKeyDown}
      />
      {open && zones.length > 0 ? <ZoneOptions zones={zones} value={value} onPick={pick} /> : null}
    </Box>
  )
}

interface DefaultRowProps {
  readonly source: TimeZoneSectionProps['source']
  readonly effectiveZone: string
  readonly onReset: () => void
}

function DefaultRow({ source, effectiveZone, onReset }: DefaultRowProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group gap="sm" wrap="wrap">
      {source === 'DEFAULT' ? (
        <Text size="sm" c="dimmed">
          {t('profile.timeZone.default', { zone: effectiveZone })}
        </Text>
      ) : null}
      {source === 'PERSON' ? (
        <Button variant="subtle" onClick={onReset} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('profile.timeZone.reset')}
        </Button>
      ) : null}
    </Group>
  )
}

export function TimeZoneSection(props: TimeZoneSectionProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="sm">
      <Text fw={500}>{t('profile.timeZone.heading')}</Text>
      <TimeZonePicker value={props.value} error={props.error} onSelect={props.onSelect} />
      <DefaultRow
        source={props.source}
        effectiveZone={props.effectiveZone}
        onReset={props.onReset}
      />
    </Stack>
  )
}
