import { AmountParseKind, parseAmountInput } from '../format/amountInput'
import type {
  NewPaymentServiceRequest,
  PaymentScheduleChangeRequest,
  PaymentServiceReplaceRequest,
  ProviderBody,
  ReminderOverrideBody,
  ServiceRemindersBody,
} from '../../../shared/api/generated/types'
import { ReminderMode } from './model'
import type { ReminderDraft, ServiceDraft } from './model'

/** Blank text is "not given": the server stores nothing for it. */
function textOrNull(text: string): string | null {
  const trimmed = text.trim()

  return trimmed === '' ? null : trimmed
}

/** The canonical amount as a number; null for an empty (unknown) amount, never zero. */
function amountOf(text: string): number | null {
  const parsed = parseAmountInput(text)

  return parsed.kind === AmountParseKind.VALID ? Number(parsed.value) : null
}

function providerBody(draft: ServiceDraft): ProviderBody {
  return {
    url: textOrNull(draft.url),
    login: textOrNull(draft.login),
    customerNumber: textOrNull(draft.customerNumber),
    phone: textOrNull(draft.phone),
    recipient: textOrNull(draft.recipient),
    accountNumber: textOrNull(draft.accountNumber),
    transferTitle: textOrNull(draft.transferTitle),
  }
}

function overrideBody(reminder: ReminderDraft): ReminderOverrideBody {
  if (reminder.mode === ReminderMode.CUSTOM) {
    return { mode: reminder.mode, days: Number(reminder.days) }
  }

  return { mode: reminder.mode }
}

function remindersBody(draft: ServiceDraft): ServiceRemindersBody {
  return {
    dueSoon: overrideBody(draft.dueSoon),
    missingInvoice: overrideBody(draft.missingInvoice),
    serviceEnd: overrideBody(draft.serviceEnd),
  }
}

/** The fields an edit and a creation share; the rhythm is not among them. */
function commonFields(draft: ServiceDraft): PaymentServiceReplaceRequest {
  const amount = amountOf(draft.amount)

  return {
    title: draft.title.trim(),
    type: draft.type,
    description: textOrNull(draft.description),
    settleMode: draft.settleMode,
    autoRenew: draft.autoRenew,
    defaultAmount: amount,
    currency: textOrNull(draft.currency),
    defaultMethodId: draft.methodId === '' ? null : draft.methodId,
    endDate: draft.endDate === '' ? null : draft.endDate,
    tagIds: [...draft.tagIds],
    provider: providerBody(draft),
    reminders: remindersBody(draft),
  }
}

/** An edit never sends the rhythm: it changes only through its own action. */
export function toReplaceRequest(draft: ServiceDraft): PaymentServiceReplaceRequest {
  return commonFields(draft)
}

/** A new service and a renewal send the rhythm with the rest. */
export function toNewRequest(draft: ServiceDraft): NewPaymentServiceRequest {
  return {
    ...commonFields(draft),
    schedule: {
      anchor: draft.anchor,
      interval: Number(draft.interval),
      unit: draft.unit,
      variant: draft.variant,
    },
  }
}

export function toScheduleRequest(
  draft: Pick<ServiceDraft, 'interval' | 'unit' | 'variant'>,
  startsOn: string,
): PaymentScheduleChangeRequest {
  return {
    interval: Number(draft.interval),
    unit: draft.unit,
    variant: draft.variant,
    startsOn,
  }
}
