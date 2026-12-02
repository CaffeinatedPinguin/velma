import { Box, Button, Group, Paper, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import type { KeyboardEvent, ReactElement } from 'react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../model'
import type { TimeZoneSectionProps } from '../model'

const SUPPORTED_TIME_ZONES = Intl.supportedValuesOf('timeZone')
const MAX_OPTIONS = 50

type Translate = ReturnType<typeof useTranslation>['t']

function matchingZones(query: string): readonly string[] {
  const normalised = query.trim().toLowerCase()
  if (normalised === '') {
    return SUPPORTED_TIME_ZONES.slice(0, MAX_OPTIONS)
  }
  const matches = SUPPORTED_TIME_ZONES.filter((zone) => zone.toLowerCase().includes(normalised))
  return matches.slice(0, MAX_OPTIONS)
}

interface TimeZoneDraft {
  readonly value: string
  readonly query: string
  readonly open: boolean
  readonly zones: readonly string[]
  readonly cancel: () => void
  readonly pick: (zone: string) => void
  readonly change: (query: string) => void
  readonly show: () => void
  readonly hide: () => void
}

// The time zone is the only setting with a draft: picking or typing a zone does
// not save it, the footer does. The query mirrors the draft so Anuluj clears both.
function useTimeZoneDraft(confirmed: string): TimeZoneDraft {
  const [value, setValue] = useState(confirmed)
  const [query, setQuery] = useState(confirmed)
  const [open, setOpen] = useState(false)
  const zones = useMemo(() => matchingZones(query), [query])

  function cancel(): void {
    setValue(confirmed)
    setQuery(confirmed)
    setOpen(false)
  }

  function pick(zone: string): void {
    setValue(zone)
    setQuery(zone)
    setOpen(false)
  }

  function change(next: string): void {
    setValue(next)
    setQuery(next)
    setOpen(true)
  }

  function show(): void {
    setOpen(true)
  }

  function hide(): void {
    setOpen(false)
  }

  return { value, query, open, zones, cancel, pick, change, show, hide }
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
  readonly draft: TimeZoneDraft
  readonly error?: string | undefined
}

function TimeZonePicker({ draft, error }: TimeZonePickerProps): ReactElement {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    const first = draft.zones[0]
    if (event.key === 'Enter' && first !== undefined) {
      event.preventDefault()
      draft.pick(first)
    }
    if (event.key === 'Escape') {
      draft.hide()
    }
  }

  return (
    <Box>
      <SearchField
        query={draft.query}
        error={error}
        onQueryChange={draft.change}
        onFocus={draft.show}
        onKeyDown={handleKeyDown}
      />
      {draft.open && draft.zones.length > 0 ? (
        <ZoneOptions zones={draft.zones} value={draft.value} onPick={draft.pick} />
      ) : null}
    </Box>
  )
}

interface DefaultRowProps {
  readonly source: TimeZoneSectionProps['source']
  readonly effectiveZone: string
  readonly onReset: () => void
}

type SourceRowRenderer = (props: DefaultRowProps, t: Translate) => ReactElement

function renderDefaultRow({ effectiveZone }: DefaultRowProps, t: Translate): ReactElement {
  return (
    <Text size="sm" c="dimmed">
      {t('profile.timeZone.default', { zone: effectiveZone })}
    </Text>
  )
}

function renderPersonRow({ effectiveZone, onReset }: DefaultRowProps, t: Translate): ReactElement {
  return (
    <>
      <Text size="sm" c="dimmed">
        {t('profile.timeZone.default', { zone: effectiveZone })}
      </Text>
      <Button variant="subtle" onClick={onReset} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('profile.timeZone.reset')}
      </Button>
    </>
  )
}

// A record keeps TypeScript honest: a new TimeZoneSource is a compile error here
// instead of an empty row at runtime.
const SOURCE_ROW: Record<TimeZoneSectionProps['source'], SourceRowRenderer> = {
  DEFAULT: renderDefaultRow,
  PERSON: renderPersonRow,
}

function DefaultRow(props: DefaultRowProps): ReactElement {
  const { t } = useTranslation()
  const row = SOURCE_ROW[props.source]
  return (
    <Group gap="sm" wrap="wrap">
      {row(props, t)}
    </Group>
  )
}

export function TimeZoneSection(props: TimeZoneSectionProps): ReactElement {
  const { t } = useTranslation()
  const draft = useTimeZoneDraft(props.value)
  const dirty = draft.value !== props.value
  const known = SUPPORTED_TIME_ZONES.includes(draft.value)

  function reset(): void {
    draft.cancel()
    props.onReset()
  }

  return (
    <Stack gap="sm">
      <Text fw={500}>{t('profile.timeZone.heading')}</Text>
      <TimeZonePicker draft={draft} error={props.error} />
      <DefaultRow source={props.source} effectiveZone={props.effectiveZone} onReset={reset} />
      <Group justify="flex-end" gap="sm">
        <Button
          variant="default"
          disabled={!dirty}
          onClick={draft.cancel}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('profile.timeZone.cancel')}
        </Button>
        <Button
          variant="filled"
          disabled={!dirty || !known}
          onClick={() => {
            props.onSave(draft.value)
          }}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('profile.timeZone.save')}
        </Button>
      </Group>
    </Stack>
  )
}
