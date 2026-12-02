import { Autocomplete, Button, Group, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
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
      <Text size="sm" c="dimmed">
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
    <Group justify="flex-end" gap="sm">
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
    </Group>
  )
}

// The time zone is the only setting with a draft: typing or picking a zone does
// not save it, the footer does. Anuluj and a reset return the draft to the value
// the server confirmed.
export function TimeZoneSection(props: TimeZoneSectionProps): ReactElement {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(props.value)
  const dirty = draft !== props.value
  const known = SUPPORTED_TIME_ZONES.includes(draft)

  return (
    <Stack gap="sm">
      <Autocomplete
        label={t('profile.timeZone.label')}
        data={SUPPORTED_TIME_ZONES}
        limit={MAX_OPTIONS}
        value={draft}
        error={props.error}
        autoComplete="off"
        onChange={setDraft}
      />
      <DefaultRow
        effectiveZone={props.effectiveZone}
        hasOwnZone={props.hasOwnZone}
        onReset={() => {
          setDraft(props.effectiveZone)
          props.onReset()
        }}
      />
      <Footer
        dirty={dirty}
        saveAllowed={known}
        onCancel={() => {
          setDraft(props.value)
        }}
        onSave={() => {
          props.onSave(draft)
        }}
      />
    </Stack>
  )
}
