import {
  ReminderMode,
  ScheduleUnit,
  ScheduleVariant,
  ServiceState,
  ServiceType,
  SettleMode,
} from '../../../shared/api/generated/enums'
import type {
  PaymentServiceResponse,
  ProviderBody,
  ReminderOverrideBody,
} from '../../../shared/api/generated/types'

export { ReminderMode, ScheduleUnit, ScheduleVariant, ServiceState, ServiceType, SettleMode }

/** The screen the address asks for: only the list, a new service, or one service. */
export const ServiceTargetKind = {
  NONE: 'none',
  NEW: 'new',
  DETAIL: 'detail',
  EDIT: 'edit',
} as const
export type ServiceTargetKind = (typeof ServiceTargetKind)[keyof typeof ServiceTargetKind]

export type ServiceTarget =
  | { readonly kind: typeof ServiceTargetKind.NONE }
  | { readonly kind: typeof ServiceTargetKind.NEW }
  | { readonly kind: typeof ServiceTargetKind.DETAIL; readonly id: string }
  | { readonly kind: typeof ServiceTargetKind.EDIT; readonly id: string }

/** The tabs of the form and of the details; the form marks the ones with an error. */
export const ServiceTab = {
  DATA: 'data',
  PROVIDER: 'provider',
  MORE: 'more',
  HISTORY: 'history',
  DOCUMENTS: 'documents',
} as const
export type ServiceTab = (typeof ServiceTab)[keyof typeof ServiceTab]

export const DEFAULT_INTERVAL = '1'
/** Offered when a reminder is switched to its own days. */
export const DEFAULT_REMINDER_DAYS = '3'

export interface ReminderDraft {
  readonly mode: ReminderMode
  readonly days: string
}

/** Everything the form edits, as text the person types; empty text is "not given". */
export interface ServiceDraft {
  readonly title: string
  readonly description: string
  readonly type: ServiceType
  readonly settleMode: SettleMode
  /** Empty is an unknown amount, never zero. */
  readonly amount: string
  readonly currency: string
  /** Empty is no default method. */
  readonly methodId: string
  readonly tagIds: readonly string[]
  /** The rhythm: written for a new service and a renewal; an existing one changes it by its own action. */
  readonly interval: string
  readonly unit: ScheduleUnit
  readonly variant: ScheduleVariant
  readonly anchor: string
  readonly autoRenew: boolean
  readonly endDate: string
  readonly url: string
  readonly login: string
  readonly customerNumber: string
  readonly phone: string
  readonly recipient: string
  readonly accountNumber: string
  readonly transferTitle: string
  readonly dueSoon: ReminderDraft
  readonly missingInvoice: ReminderDraft
  readonly serviceEnd: ReminderDraft
}

const INHERIT: ReminderDraft = { mode: ReminderMode.INHERIT, days: '' }

/** A new service: a bill, paid by hand, monthly from `today`. */
export function emptyDraft(today: string): ServiceDraft {
  return {
    title: '',
    description: '',
    type: ServiceType.BILL,
    settleMode: SettleMode.MANUAL,
    amount: '',
    currency: '',
    methodId: '',
    tagIds: [],
    interval: DEFAULT_INTERVAL,
    unit: ScheduleUnit.MONTHS,
    variant: ScheduleVariant.FIXED_DAY,
    anchor: today,
    autoRenew: true,
    endDate: '',
    url: '',
    login: '',
    customerNumber: '',
    phone: '',
    recipient: '',
    accountNumber: '',
    transferTitle: '',
    dueSoon: INHERIT,
    missingInvoice: INHERIT,
    serviceEnd: INHERIT,
  }
}

const AMOUNT_DECIMALS = 2

function reminderDraft(body: ReminderOverrideBody | null | undefined): ReminderDraft {
  if (body === null || body === undefined) {
    return INHERIT
  }

  return {
    mode: body.mode,
    days: body.days === null || body.days === undefined ? '' : String(body.days),
  }
}

function providerOf(service: PaymentServiceResponse): Required<ProviderBodyText> {
  const provider = service.provider

  return {
    url: provider.url ?? '',
    login: provider.login ?? '',
    customerNumber: provider.customerNumber ?? '',
    phone: provider.phone ?? '',
    recipient: provider.recipient ?? '',
    accountNumber: provider.accountNumber ?? '',
    transferTitle: provider.transferTitle ?? '',
  }
}

type ProviderBodyText = { [Key in keyof ProviderBody]: string }

/** The form of an existing service. The rhythm fields are read only; a save never sends them. */
export function draftFromService(service: PaymentServiceResponse): ServiceDraft {
  const amount = service.defaultAmount

  return {
    title: service.title,
    description: service.description ?? '',
    type: service.type,
    settleMode: service.settleMode,
    amount: amount === null || amount === undefined ? '' : amount.toFixed(AMOUNT_DECIMALS),
    currency: service.currency ?? '',
    methodId: service.method?.id ?? '',
    tagIds: service.tags.map((tag) => tag.id),
    interval: String(service.schedule.interval),
    unit: service.schedule.unit,
    variant: service.schedule.variant,
    anchor: service.schedule.anchor,
    autoRenew: service.autoRenew,
    endDate: service.endDate ?? '',
    ...providerOf(service),
    dueSoon: reminderDraft(service.reminders.dueSoon),
    missingInvoice: reminderDraft(service.reminders.missingInvoice),
    serviceEnd: reminderDraft(service.reminders.serviceEnd),
  }
}

/** A retired method cannot be the default of a new service, so a renewal leaves it out. */
export function hasRetiredMethod(service: PaymentServiceResponse): boolean {
  return service.method?.retired === true
}

/**
 * The draft of a renewal: everything of the old service except a retired method,
 * a fresh rhythm start, no end (the new service runs until it is ended).
 */
export function renewalDraft(service: PaymentServiceResponse, firstDue: string): ServiceDraft {
  return {
    ...draftFromService(service),
    methodId: hasRetiredMethod(service) ? '' : (service.method?.id ?? ''),
    anchor: firstDue,
    endDate: '',
    autoRenew: true,
  }
}

/** Whether a draft differs from the one the form opened with. */
export function isDraftDirty(draft: ServiceDraft, base: ServiceDraft): boolean {
  return JSON.stringify(draft) !== JSON.stringify(base)
}

/** An ended service cannot be renewed again, and a renewed one only has the link. */
export function canRenew(service: PaymentServiceResponse): boolean {
  return service.next === null || service.next === undefined
}

export function isEnded(state: ServiceState): boolean {
  return state === ServiceState.ENDED
}

/** Both date dialogs set the date the access ends; cancelling the renewal also switches the renewal off. */
export const EndDialogKind = { END: 'end', CANCEL_RENEWAL: 'cancelRenewal' } as const
export type EndDialogKind = (typeof EndDialogKind)[keyof typeof EndDialogKind]
