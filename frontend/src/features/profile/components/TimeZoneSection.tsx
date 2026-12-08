import { Autocomplete, Button, Group, Text } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionFooter, SettingRow, TOUCH_TARGET_REM } from '../../../shared/ui'
import type { TimeZoneSectionProps } from '../model'

const SUPPORTED_TIME_ZONES = Intl.supportedValuesOf('timeZone')
const MAX_OPTIONS = 50

interface DefaultRowProps {
  readonly effectiveZone: string
  readonly hasOwnZone: boolean
  readonly onReset: () => void
}

function DefaultRow({ effectiveZone, hasOwnZone, onReset }: DefaultRowProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group gap="sm" wrap="wrap">
      <Text size="xs" c="dimmed">
        {t('profile.timeZone.default', { zone: effectiveZone })}
      </Text>
      {hasOwnZone ? (
        <Button variant="subtle" onClick={onReset} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('profile.timeZone.reset')}
        </Button>
      ) : null}
    </Group>
  )
}

interface FooterProps {
  readonly dirty: boolean
  readonly saveAllowed: boolean
  readonly onCancel: () => void
  readonly onSave: () => void
}

function Footer({ dirty, saveAllowed, onCancel, onSave }: FooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <SectionFooter>
      <Button
        variant="default"
        disabled={!dirty}
        onClick={onCancel}
        style={{ minHeight: TOUCH_TARGET_REM }}
      >
        {t('profile.timeZone.cancel')}
      </Button>
      <Button
        variant="filled"
        disabled={!dirty || !saveAllowed}
        onClick={onSave}
        style={{ minHeight: TOUCH_TARGET_REM }}
      >
        {t('profile.timeZone.save')}
      </Button>
    </SectionFooter>
  )
}

interface ZoneInputProps {
  readonly value: string
  readonly error: ReactNode
  readonly onChange: (value: string) => void
  readonly onLeft: (left: boolean) => void
}

function ZoneInput({ value, error, onChange, onLeft }: ZoneInputProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Autocomplete
      aria-label={t('profile.timeZone.label')}
      data={SUPPORTED_TIME_ZONES}
      limit={MAX_OPTIONS}
      value={value}
      error={error}
      autoComplete="off"
      onChange={onChange}
      onFocus={() => {
        onLeft(false)
      }}
      onBlur={() => {
        onLeft(true)
      }}
    />
  )
}

/** True once the draft can no longer become a supported zone by typing on. */
function isUnknownZone(draft: string, left: boolean): boolean {
  if (SUPPORTED_TIME_ZONES.includes(draft)) {
    return false
  }
  const typed = draft.toLowerCase()
  return left || !SUPPORTED_TIME_ZONES.some((zone) => zone.toLowerCase().includes(typed))
}

// The time zone is the only setting with a draft: typing or picking a zone does
// not save it, the footer does. Anuluj and a reset return the draft to the value
// the server confirmed.
export function TimeZoneSection(props: TimeZoneSectionProps): ReactElement {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(props.value)
  const [left, setLeft] = useState(false)
  const dirty = draft !== props.value
  const unknown = dirty && isUnknownZone(draft, left)

  return (
    <>
      <SettingRow label={t('profile.timeZone.label')}>
        <ZoneInput
          value={draft}
          error={props.error ?? (unknown ? t('profile.timeZone.unknown') : undefined)}
          onChange={setDraft}
          onLeft={setLeft}
        />
        <DefaultRow
          effectiveZone={props.effectiveZone}
          hasOwnZone={props.hasOwnZone}
          onReset={() => {
            setDraft(props.effectiveZone)
            props.onReset()
          }}
        />
      </SettingRow>
      <Footer
        dirty={dirty}
        saveAllowed={SUPPORTED_TIME_ZONES.includes(draft)}
        onCancel={() => {
          setDraft(props.value)
        }}
        onSave={() => {
          props.onSave(draft)
        }}
      />
    </>
  )
}
