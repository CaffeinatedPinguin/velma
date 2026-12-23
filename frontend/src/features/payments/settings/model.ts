import type {
  PaymentSettingsRequest,
  PaymentSettingsResponse,
} from '../../../shared/api/generated/types'

export const DAYS_MIN = 0
export const DAYS_MAX = 365
const DAYS_PATTERN = /^\d{1,3}$/

export const RuleKey = {
  DUE_SOON: 'dueSoon',
  MISSING_INVOICE: 'missingInvoice',
  SERVICE_END: 'serviceEnd',
  CARD_EXPIRY: 'cardExpiry',
} as const
export type RuleKey = (typeof RuleKey)[keyof typeof RuleKey]

/** Whether the days count before the date of the rule or after it. */
export const RuleUnit = { BEFORE: 'before', AFTER: 'after' } as const
export type RuleUnit = (typeof RuleUnit)[keyof typeof RuleUnit]

export const GroupKey = { TERMS: 'terms', VALIDITY: 'validity' } as const
export type GroupKey = (typeof GroupKey)[keyof typeof GroupKey]

export interface RuleGroup {
  readonly titleKey: GroupKey
  readonly rules: readonly { readonly key: RuleKey; readonly unit: RuleUnit }[]
}

/** The two groups of the card, left and right; a new kind is one more line here. */
export const RULE_GROUPS: readonly RuleGroup[] = [
  {
    titleKey: GroupKey.TERMS,
    rules: [
      { key: RuleKey.DUE_SOON, unit: RuleUnit.BEFORE },
      { key: RuleKey.MISSING_INVOICE, unit: RuleUnit.AFTER },
    ],
  },
  {
    titleKey: GroupKey.VALIDITY,
    rules: [
      { key: RuleKey.SERVICE_END, unit: RuleUnit.BEFORE },
      { key: RuleKey.CARD_EXPIRY, unit: RuleUnit.BEFORE },
    ],
  },
]

export interface RuleDraft {
  readonly enabled: boolean
  readonly days: string
}

export type SettingsDraft = Readonly<Record<RuleKey, RuleDraft>>

const RULE_KEYS: readonly RuleKey[] = Object.values(RuleKey)

function isRule(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return 'enabled' in value && 'days' in value
}

/** A reply that is not the four rules (an empty body, a wrong shape) is no settings. */
export function isPaymentSettings(value: unknown): value is PaymentSettingsResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    RULE_KEYS.every((key) => key in value && isRule((value as Record<string, unknown>)[key]))
  )
}

export function draftFromSettings(settings: PaymentSettingsResponse): SettingsDraft {
  const rule = (key: RuleKey): RuleDraft => ({
    enabled: settings[key].enabled,
    days: String(settings[key].days),
  })

  return {
    dueSoon: rule(RuleKey.DUE_SOON),
    missingInvoice: rule(RuleKey.MISSING_INVOICE),
    serviceEnd: rule(RuleKey.SERVICE_END),
    cardExpiry: rule(RuleKey.CARD_EXPIRY),
  }
}

export function isDaysValid(days: string): boolean {
  const value = days.trim()

  return DAYS_PATTERN.test(value) && Number(value) >= DAYS_MIN && Number(value) <= DAYS_MAX
}

/** A count is checked only while its kind is on; an off kind keeps its stored count. */
export function invalidRules(draft: SettingsDraft): ReadonlySet<RuleKey> {
  return new Set(RULE_KEYS.filter((key) => draft[key].enabled && !isDaysValid(draft[key].days)))
}

export function isSettingsDirty(draft: SettingsDraft, base: SettingsDraft): boolean {
  return RULE_KEYS.some(
    (key) => draft[key].enabled !== base[key].enabled || draft[key].days !== base[key].days,
  )
}

/** The request of a valid draft; an off kind with an unusable count sends the stored one. */
export function toSettingsRequest(
  draft: SettingsDraft,
  base: SettingsDraft,
): PaymentSettingsRequest {
  const rule = (key: RuleKey): { enabled: boolean; days: number } => {
    const source = isDaysValid(draft[key].days) ? draft[key] : base[key]

    return { enabled: draft[key].enabled, days: Number(source.days.trim()) }
  }

  return {
    dueSoon: rule(RuleKey.DUE_SOON),
    missingInvoice: rule(RuleKey.MISSING_INVOICE),
    serviceEnd: rule(RuleKey.SERVICE_END),
    cardExpiry: rule(RuleKey.CARD_EXPIRY),
  }
}
