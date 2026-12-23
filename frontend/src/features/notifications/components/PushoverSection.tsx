import {
  Alert,
  Anchor,
  Badge,
  Button,
  Group,
  PasswordInput,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core'
import { IconExternalLink } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionBlock, SettingRow, TOUCH_TARGET_REM } from '../../../shared/ui'
import { PushoverStatus } from '../model'
import type { PushoverModel } from '../model'
import { usePushoverSettings } from '../usePushoverSettings'
import { PushoverDeleteDialog } from './PushoverDeleteDialog'

const PUSHOVER_APPS_URL = 'https://pushover.net/apps/build'
const ICON_SIZE = '1rem'
const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }

interface PushoverStateProps {
  readonly configured: boolean
}

function PushoverState({ configured }: PushoverStateProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Group gap="sm" wrap="wrap">
      <Text fw={600} size="sm">
        {t('notifications.pushover.heading')}
      </Text>
      <Badge color={configured ? 'green' : 'gray'}>
        {configured
          ? t('notifications.pushover.configured')
          : t('notifications.pushover.notConfigured')}
      </Badge>
    </Group>
  )
}

// The only link in the block: the person creates a Pushover application there
// and copies its token and user key.
function PushoverHint(): ReactElement {
  const { t } = useTranslation()

  return (
    <Group gap="xs" wrap="wrap">
      <Text size="sm" c="dimmed">
        {t('notifications.pushover.hint')}
      </Text>
      <Tooltip
        label={t('notifications.pushover.linkTooltip')}
        events={{ hover: true, focus: true, touch: false }}
      >
        <Anchor
          href={PUSHOVER_APPS_URL}
          target="_blank"
          rel="noreferrer"
          size="sm"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: TOUCH_TARGET_REM }}
        >
          <IconExternalLink size={ICON_SIZE} aria-hidden />
          <Text component="span" ml="xs">
            {t('notifications.pushover.linkLabel')}
          </Text>
        </Anchor>
      </Tooltip>
    </Group>
  )
}

interface PushoverBlockProps {
  readonly model: PushoverModel
}

interface KeyFieldProps {
  readonly label: string
  readonly toggleLabel: string
  readonly name: string
  readonly value: string
  readonly disabled: boolean
  readonly onChange: (value: string) => void
}

// The two keys are secrets: no `name` autofill, no value from the server. The
// eye is an icon too, so it carries both an accessible name and a tooltip.
function KeyField({
  label,
  toggleLabel,
  name,
  value,
  disabled,
  onChange,
}: KeyFieldProps): ReactElement {
  return (
    <SettingRow label={label}>
      <PasswordInput
        aria-label={label}
        name={name}
        autoComplete="off"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.currentTarget.value)
        }}
        styles={FIELD_STYLES}
        visibilityToggleFocusable
        visibilityToggleButtonProps={{
          'aria-label': toggleLabel,
          title: toggleLabel,
          style: { minHeight: TOUCH_TARGET_REM, minWidth: TOUCH_TARGET_REM },
        }}
      />
    </SettingRow>
  )
}

function PushoverFields({ model }: PushoverBlockProps): ReactElement {
  const { t } = useTranslation()
  const disabled = !model.available || model.saving
  const toggleLabel = t('notifications.pushover.toggleVisibility')

  return (
    <>
      <KeyField
        label={t('notifications.pushover.applicationToken')}
        toggleLabel={toggleLabel}
        name="applicationToken"
        value={model.applicationToken}
        disabled={disabled}
        onChange={model.setApplicationToken}
      />
      <KeyField
        label={t('notifications.pushover.userKey')}
        toggleLabel={toggleLabel}
        name="userKey"
        value={model.userKey}
        disabled={disabled}
        onChange={model.setUserKey}
      />
    </>
  )
}

// One right-aligned row like the regional footer; on the phone it wraps. The
// test needs the server key, so it stays visible but disabled without one.
function PushoverButtons({ model }: PushoverBlockProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Group justify="flex-end" gap="sm">
      <Button
        loading={model.saving}
        disabled={model.saveDisabled}
        onClick={model.save}
        style={{ minHeight: TOUCH_TARGET_REM }}
      >
        {t('notifications.pushover.save')}
      </Button>
      {model.configured ? (
        <>
          <Button
            variant="default"
            disabled={!model.available}
            loading={model.testing}
            onClick={model.sendTest}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t('notifications.pushover.test')}
          </Button>
          <Button
            variant="subtle"
            color="red"
            onClick={model.askRemove}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t('notifications.pushover.delete')}
          </Button>
        </>
      ) : null}
    </Group>
  )
}

function PushoverNotice({ model }: PushoverBlockProps): ReactElement | null {
  if (model.notice === null) {
    return null
  }

  return (
    <SectionBlock>
      <Alert
        color={model.notice.error ? 'red' : 'green'}
        role={model.notice.error ? 'alert' : 'status'}
      >
        {model.notice.text}
      </Alert>
    </SectionBlock>
  )
}

function PushoverUnready({ model }: PushoverBlockProps): ReactElement {
  const { t } = useTranslation()

  return (
    <SectionBlock>
      {model.status === PushoverStatus.LOADING ? (
        <Text c="dimmed">{t('notifications.loading')}</Text>
      ) : (
        <Alert color="red" title={t('notifications.loadError')}>
          <Button variant="default" onClick={model.retry} style={{ minHeight: TOUCH_TARGET_REM }}>
            {t('common.tryAgain')}
          </Button>
        </Alert>
      )}
    </SectionBlock>
  )
}

function PushoverContent({ model }: PushoverBlockProps): ReactElement {
  const { t } = useTranslation()

  if (model.status === PushoverStatus.LOADING || model.status === PushoverStatus.ERROR) {
    return <PushoverUnready model={model} />
  }

  return (
    <>
      <SectionBlock>
        <Stack gap="xs">
          <PushoverState configured={model.configured} />
          {model.available ? null : (
            <Alert color="yellow" role="alert">
              {t('notifications.error.notification_encryption_unavailable')}
            </Alert>
          )}
          <PushoverHint />
        </Stack>
      </SectionBlock>
      <PushoverFields model={model} />
      <SectionBlock>
        <PushoverButtons model={model} />
      </SectionBlock>
      <PushoverNotice model={model} />
      {model.confirming ? <PushoverDeleteDialog model={model} /> : null}
    </>
  )
}

export function PushoverSection(): ReactElement {
  const model = usePushoverSettings()

  return <PushoverContent model={model} />
}
