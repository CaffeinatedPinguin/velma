import { Alert, Button, Skeleton, Stack, Switch, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentSettingsResponse } from '../../../shared/api/generated/types'
import {
  FieldError,
  SectionBlock,
  SectionCard,
  SectionFooter,
  TOUCH_TARGET_REM,
} from '../../../shared/ui'
import { usePaymentSettings } from './api/settings.queries'
import { isPaymentSettings, RULE_GROUPS, RuleUnit } from './model'
import type { RuleDraft, RuleGroup, RuleKey } from './model'
import { useSettingsDraft } from './useSettingsDraft'
import type { SettingsDraftModel } from './useSettingsDraft'
import styles from './settings.module.css'

const DAYS_MAX_LENGTH = 3
const DAYS_INPUT_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }

interface PaymentReminderSettingsProps {
  /**
   * Whether Pushover is set up, from the Notifications section; null while that
   * is not known. A `false` shows the warning that reminders will not arrive.
   */
  readonly pushoverConfigured?: boolean | null | undefined
}

interface RuleRowProps {
  readonly ruleKey: RuleKey
  readonly unit: RuleUnit
  readonly rule: RuleDraft
  readonly invalid: boolean
  readonly disabled: boolean
  readonly onChange: (patch: Partial<RuleDraft>) => void
}

function RuleRow({ ruleKey, unit, rule, invalid, disabled, onChange }: RuleRowProps): ReactElement {
  const { t } = useTranslation()
  const name = t(`payments.settings.rule.${ruleKey}`)
  const unitKey = unit === RuleUnit.BEFORE ? 'before' : 'after'

  return (
    <>
      <div className={styles.rule}>
        <span className={styles.days}>
          <TextInput
            className={styles.daysInput}
            aria-label={t('payments.settings.daysLabel', { rule: name })}
            value={rule.days}
            disabled={disabled || !rule.enabled}
            inputMode="numeric"
            autoComplete="off"
            maxLength={DAYS_MAX_LENGTH}
            error={invalid}
            styles={DAYS_INPUT_STYLES}
            onChange={(event) => {
              onChange({ days: event.currentTarget.value.replace(/\D/g, '') })
            }}
          />
          <span className={styles.unit}>{t(`payments.settings.unit.${unitKey}`)}</span>
        </span>
        <span className={styles.name}>{name}</span>
        <Switch
          aria-label={name}
          checked={rule.enabled}
          disabled={disabled}
          onChange={(event) => {
            onChange({ enabled: event.currentTarget.checked })
          }}
        />
      </div>
      {invalid ? <FieldError message={t('payments.settings.daysError')} /> : null}
    </>
  )
}

function RuleGroupView({
  group,
  model,
}: {
  readonly group: RuleGroup
  readonly model: SettingsDraftModel
}): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.group}>
      <h3 className={styles.groupTitle}>{t(`payments.settings.group.${group.titleKey}`)}</h3>
      {group.rules.map((rule) => (
        <RuleRow
          key={rule.key}
          ruleKey={rule.key}
          unit={rule.unit}
          rule={model.draft[rule.key]}
          invalid={model.invalid.has(rule.key)}
          disabled={model.saving}
          onChange={(patch) => {
            model.change(rule.key, patch)
          }}
        />
      ))}
    </div>
  )
}

function SaveFeedback({ model }: { readonly model: SettingsDraftModel }): ReactElement | null {
  const { t } = useTranslation()

  if (model.saveFailed) {
    return (
      <SectionBlock>
        <Alert color="red" role="alert" title={t('payments.settings.saveError')}>
          {t('payments.settings.saveErrorText')}
        </Alert>
      </SectionBlock>
    )
  }

  return model.saved && !model.dirty ? (
    <SectionBlock>
      <span role="status">{t('payments.settings.saved')}</span>
    </SectionBlock>
  ) : null
}

function SettingsForm({
  settings,
  pushoverConfigured,
}: {
  readonly settings: PaymentSettingsResponse
  readonly pushoverConfigured: boolean | null
}): ReactElement {
  const { t } = useTranslation()
  const model = useSettingsDraft(settings)

  return (
    <>
      {pushoverConfigured === false ? (
        <div className={styles.warnNotice} role="status">
          {t('payments.settings.pushoverMissing')}
        </div>
      ) : null}
      <div className={styles.groups}>
        {RULE_GROUPS.map((group) => (
          <RuleGroupView key={group.titleKey} group={group} model={model} />
        ))}
      </div>
      <SaveFeedback model={model} />
      <SectionFooter>
        <Button variant="default" disabled={!model.dirty || model.saving} onClick={model.cancel}>
          {t('payments.settings.cancel')}
        </Button>
        <Button
          loading={model.saving}
          disabled={!model.dirty || model.saving || model.invalid.size > 0}
          onClick={model.submit}
        >
          {t(model.saving ? 'payments.settings.saving' : 'payments.settings.save')}
        </Button>
      </SectionFooter>
    </>
  )
}

function Unready({ failed, onRetry }: { readonly failed: boolean; readonly onRetry: () => void }) {
  const { t } = useTranslation()

  return (
    <SectionBlock>
      {failed ? (
        <Alert color="red" role="alert" title={t('payments.settings.loadError')}>
          <Button variant="default" onClick={onRetry}>
            {t('payments.settings.retry')}
          </Button>
        </Alert>
      ) : (
        <Stack gap="xs" aria-busy="true" aria-label={t('payments.settings.loading')}>
          <Skeleton height="2.5rem" />
          <Skeleton height="2.5rem" />
        </Stack>
      )}
    </SectionBlock>
  )
}

/**
 * The payment reminders card of the Settings screen: four kinds in two groups,
 * each with its days and a switch, saved together with "Zapisz zmiany" like the
 * other cards that have a footer.
 */
export function PaymentReminderSettings({
  pushoverConfigured = null,
}: PaymentReminderSettingsProps): ReactElement {
  const { t } = useTranslation()
  const query = usePaymentSettings()

  return (
    <SectionCard heading={t('payments.settings.heading')}>
      {isPaymentSettings(query.data) ? (
        <SettingsForm settings={query.data} pushoverConfigured={pushoverConfigured} />
      ) : (
        <Unready
          failed={query.isError || !query.isPending}
          onRetry={() => {
            void query.refetch()
          }}
        />
      )}
    </SectionCard>
  )
}
