// This file is generated, do not edit.
// Source: api/openapi/public.json

export const ErrorCode = {
  APPEND_REQUEST_CONFLICT: 'append_request_conflict',
  BAD_REQUEST: 'bad_request',
  CREDENTIAL_CONFLICT: 'credential_conflict',
  FILE_NAME_INVALID: 'file_name_invalid',
  FILE_TOO_LARGE: 'file_too_large',
  FILE_TYPE_NOT_ALLOWED: 'file_type_not_allowed',
  FORBIDDEN: 'forbidden',
  INTERNAL_ERROR: 'internal_error',
  INVALID_BODY: 'invalid_body',
  INVALID_CREDENTIALS: 'invalid_credentials',
  INVALID_NOTE_FILTER: 'invalid_note_filter',
  INVALID_OCCURRENCE_WINDOW: 'invalid_occurrence_window',
  INVALID_PASSWORD: 'invalid_password',
  INVALID_REMINDER: 'invalid_reminder',
  INVALID_SCHEDULE: 'invalid_schedule',
  INVALID_SCHEDULE_RANGE: 'invalid_schedule_range',
  INVALID_SORT: 'invalid_sort',
  INVALID_TASK_FILTER: 'invalid_task_filter',
  KANBAN_COLUMN_NAME_INVALID: 'kanban_column_name_invalid',
  KANBAN_COLUMN_NOT_FOUND: 'kanban_column_not_found',
  KANBAN_COLUMN_NOT_IN_LIST: 'kanban_column_not_in_list',
  KANBAN_COLUMN_POSITION_INVALID: 'kanban_column_position_invalid',
  LOCAL_USERNAME_TAKEN: 'local_username_taken',
  METHOD_NOT_ALLOWED: 'method_not_allowed',
  NOT_ACCEPTABLE: 'not_acceptable',
  NOT_FOUND: 'not_found',
  NOTE_ARCHIVED: 'note_archived',
  NOTE_CIPHER_INVALID: 'note_cipher_invalid',
  NOTE_CONTENT_INVALID: 'note_content_invalid',
  NOTE_ENCRYPTION_MISMATCH: 'note_encryption_mismatch',
  NOTE_FLAGS_INVALID: 'note_flags_invalid',
  NOTE_HAS_ATTACHMENTS: 'note_has_attachments',
  NOTE_LIST_NAME_INVALID: 'note_list_name_invalid',
  NOTE_LIST_NOT_EMPTY: 'note_list_not_empty',
  NOTE_LIST_NOT_FOUND: 'note_list_not_found',
  NOTE_LIST_POSITION_INVALID: 'note_list_position_invalid',
  NOTE_NOT_FOUND: 'note_not_found',
  NOTE_TAGS_INVALID: 'note_tags_invalid',
  NOTE_TITLE_INVALID: 'note_title_invalid',
  NOTIFICATION_ENCRYPTION_UNAVAILABLE: 'notification_encryption_unavailable',
  OCCURRENCE_ALREADY_SETTLED: 'occurrence_already_settled',
  OCCURRENCE_AMOUNT_INVALID: 'occurrence_amount_invalid',
  OCCURRENCE_AMOUNT_REQUIRED: 'occurrence_amount_required',
  OCCURRENCE_CHANGED: 'occurrence_changed',
  OCCURRENCE_CURRENCY_REQUIRED: 'occurrence_currency_required',
  OCCURRENCE_MOMENT_OUT_OF_RANGE: 'occurrence_moment_out_of_range',
  OCCURRENCE_NOT_FOUND: 'occurrence_not_found',
  OCCURRENCE_NOT_IN_SERIES: 'occurrence_not_in_series',
  OCCURRENCE_NOT_ONE_OFF: 'occurrence_not_one_off',
  OCCURRENCE_NOT_SETTLED: 'occurrence_not_settled',
  OCCURRENCE_STATUS_INVALID: 'occurrence_status_invalid',
  OCCURRENCE_TARGET_NOT_ALLOWED: 'occurrence_target_not_allowed',
  OCCURRENCE_TITLE_INVALID: 'occurrence_title_invalid',
  PASSWORD_CHANGE_REQUIRED: 'password_change_required',
  PASSWORD_MISMATCH: 'password_mismatch',
  PAYLOAD_TOO_LARGE: 'payload_too_large',
  PAYMENT_DATE_OUT_OF_RANGE: 'payment_date_out_of_range',
  PAYMENT_METHOD_EXPIRY_INCOMPLETE: 'payment_method_expiry_incomplete',
  PAYMENT_METHOD_FIELD_NOT_ALLOWED: 'payment_method_field_not_allowed',
  PAYMENT_METHOD_IN_USE: 'payment_method_in_use',
  PAYMENT_METHOD_NAME_INVALID: 'payment_method_name_invalid',
  PAYMENT_METHOD_NOT_FOUND: 'payment_method_not_found',
  PAYMENT_METHOD_RETIRED: 'payment_method_retired',
  PAYMENT_METHOD_SINGLE_USE_DEFAULT: 'payment_method_single_use_default',
  PAYMENT_METHOD_SINGLE_USE_SPENT: 'payment_method_single_use_spent',
  PAYMENT_PROVIDER_URL_INVALID: 'payment_provider_url_invalid',
  PAYMENT_REMINDER_OVERRIDE_INVALID: 'payment_reminder_override_invalid',
  PAYMENT_RENEWAL_ANCHOR_INVALID: 'payment_renewal_anchor_invalid',
  PAYMENT_RENEWAL_CONFLICTS_WITH_HISTORY: 'payment_renewal_conflicts_with_history',
  PAYMENT_SCHEDULE_TOO_LONG: 'payment_schedule_too_long',
  PAYMENT_SERVICE_ALREADY_RENEWED: 'payment_service_already_renewed',
  PAYMENT_SERVICE_CURRENCY_REQUIRED: 'payment_service_currency_required',
  PAYMENT_SERVICE_END_BEFORE_START: 'payment_service_end_before_start',
  PAYMENT_SERVICE_END_DATE_REQUIRED: 'payment_service_end_date_required',
  PAYMENT_SERVICE_END_LOCKED: 'payment_service_end_locked',
  PAYMENT_SERVICE_HAS_RENEWAL: 'payment_service_has_renewal',
  PAYMENT_SERVICE_METHOD_RETIRED: 'payment_service_method_retired',
  PAYMENT_SERVICE_METHOD_SINGLE_USE: 'payment_service_method_single_use',
  PAYMENT_SERVICE_NOT_FOUND: 'payment_service_not_found',
  PAYMENT_SERVICE_TITLE_INVALID: 'payment_service_title_invalid',
  PRIVATE_SESSION_REQUIRED: 'private_session_required',
  PUSHOVER_NOT_CONFIGURED: 'pushover_not_configured',
  PUSHOVER_TEST_FAILED: 'pushover_test_failed',
  RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE: 'recurrence_not_allowed_for_multi_day_range',
  RECURRENCE_REQUIRES_SCHEDULE: 'recurrence_requires_schedule',
  RECURRENCE_WEEKDAYS_ANCHOR_INVALID: 'recurrence_weekdays_anchor_invalid',
  REMINDER_DATE_IN_PAST: 'reminder_date_in_past',
  REMINDER_NOT_ALLOWED_FOR_RANGE: 'reminder_not_allowed_for_range',
  REMINDER_REQUIRES_SCHEDULE: 'reminder_requires_schedule',
  SCHEDULE_CHANGE_NOT_ALLOWED: 'schedule_change_not_allowed',
  SEARCH_QUERY_INVALID: 'search_query_invalid',
  TAG_NAME_INVALID: 'tag_name_invalid',
  TAG_NAME_TAKEN: 'tag_name_taken',
  TAG_NOT_FOUND: 'tag_not_found',
  TASK_ARCHIVED: 'task_archived',
  TASK_DESCRIPTION_INVALID: 'task_description_invalid',
  TASK_LIST_NAME_INVALID: 'task_list_name_invalid',
  TASK_LIST_NOT_EMPTY: 'task_list_not_empty',
  TASK_LIST_NOT_FOUND: 'task_list_not_found',
  TASK_LIST_POSITION_INVALID: 'task_list_position_invalid',
  TASK_NOT_ACTIVE: 'task_not_active',
  TASK_NOT_FOUND: 'task_not_found',
  TASK_NOT_RECURRING: 'task_not_recurring',
  TASK_NOT_REORDERABLE: 'task_not_reorderable',
  TASK_POSITION_INVALID: 'task_position_invalid',
  TASK_TAGS_TOO_MANY: 'task_tags_too_many',
  TASK_TITLE_INVALID: 'task_title_invalid',
  TASK_ZONE_INVALID: 'task_zone_invalid',
  TOKEN_EXPIRY_INVALID: 'token_expiry_invalid',
  TOKEN_NAME_INVALID: 'token_name_invalid',
  TOKEN_NOT_FOUND: 'token_not_found',
  TOO_MANY_REQUESTS: 'too_many_requests',
  UNAUTHENTICATED: 'unauthenticated',
  UNKNOWN_FIELD: 'unknown_field',
  UNSUPPORTED_MEDIA_TYPE: 'unsupported_media_type',
  VALID_TIME_ZONE: 'valid_time_zone',
  VALIDATION_FAILED: 'validation_failed',
  VAULT_ALREADY_SET: 'vault_already_set',
  VAULT_NOT_SET: 'vault_not_set',
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

export const Language = {
  EN: 'EN',
  PL: 'PL',
} as const

export type Language = (typeof Language)[keyof typeof Language]

export const OccurrenceBucket = {
  AWAITING_INVOICE: 'AWAITING_INVOICE',
  DUE: 'DUE',
  OVERDUE: 'OVERDUE',
  SETTLED: 'SETTLED',
  SKIPPED: 'SKIPPED',
} as const

export type OccurrenceBucket = (typeof OccurrenceBucket)[keyof typeof OccurrenceBucket]

export const OccurrenceOrigin = {
  ADDITIONAL: 'ADDITIONAL',
  ONE_OFF: 'ONE_OFF',
  SCHEDULE: 'SCHEDULE',
} as const

export type OccurrenceOrigin = (typeof OccurrenceOrigin)[keyof typeof OccurrenceOrigin]

export const OccurrenceStatus = {
  COMPLETED: 'COMPLETED',
  OPEN: 'OPEN',
  SKIPPED: 'SKIPPED',
} as const

export type OccurrenceStatus = (typeof OccurrenceStatus)[keyof typeof OccurrenceStatus]

export const PaymentMethodType = {
  BANK_ACCOUNT: 'BANK_ACCOUNT',
  CARD: 'CARD',
  CASH: 'CASH',
  OTHER: 'OTHER',
  PAYPAL: 'PAYPAL',
} as const

export type PaymentMethodType = (typeof PaymentMethodType)[keyof typeof PaymentMethodType]

export const PaymentStatus = {
  AUTO_SETTLED: 'AUTO_SETTLED',
  AWAITING_INVOICE: 'AWAITING_INVOICE',
  EXPECTED: 'EXPECTED',
  PAID_MANUAL: 'PAID_MANUAL',
  SKIPPED: 'SKIPPED',
} as const

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus]

export const Recurrence = {
  DAILY: 'DAILY',
  MONTHLY: 'MONTHLY',
  WEEKDAYS: 'WEEKDAYS',
  WEEKLY: 'WEEKLY',
  YEARLY: 'YEARLY',
} as const

export type Recurrence = (typeof Recurrence)[keyof typeof Recurrence]

export const ReminderMode = {
  CUSTOM: 'CUSTOM',
  INHERIT: 'INHERIT',
  OFF: 'OFF',
} as const

export type ReminderMode = (typeof ReminderMode)[keyof typeof ReminderMode]

export const ScheduleUnit = {
  DAYS: 'DAYS',
  MONTHS: 'MONTHS',
  WEEKS: 'WEEKS',
  YEARS: 'YEARS',
} as const

export type ScheduleUnit = (typeof ScheduleUnit)[keyof typeof ScheduleUnit]

export const ScheduleVariant = {
  FIXED_DAY: 'FIXED_DAY',
  UNTIL_INVOICE: 'UNTIL_INVOICE',
} as const

export type ScheduleVariant = (typeof ScheduleVariant)[keyof typeof ScheduleVariant]

export const ServiceState = {
  ACTIVE: 'ACTIVE',
  ENDED: 'ENDED',
} as const

export type ServiceState = (typeof ServiceState)[keyof typeof ServiceState]

export const ServiceType = {
  BILL: 'BILL',
  SUBSCRIPTION: 'SUBSCRIPTION',
} as const

export type ServiceType = (typeof ServiceType)[keyof typeof ServiceType]

export const SettleMode = {
  AUTO: 'AUTO',
  MANUAL: 'MANUAL',
} as const

export type SettleMode = (typeof SettleMode)[keyof typeof SettleMode]

export const TagColor = {
  BLUE: 'BLUE',
  GREEN: 'GREEN',
  INDIGO: 'INDIGO',
  ORANGE: 'ORANGE',
  PINK: 'PINK',
  RED: 'RED',
  TEAL: 'TEAL',
  VIOLET: 'VIOLET',
} as const

export type TagColor = (typeof TagColor)[keyof typeof TagColor]

export const TaskPriority = {
  HIGH: 'HIGH',
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  NONE: 'NONE',
} as const

export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority]

export const TimeZoneSource = {
  DEFAULT: 'DEFAULT',
  PERSON: 'PERSON',
} as const

export type TimeZoneSource = (typeof TimeZoneSource)[keyof typeof TimeZoneSource]

export const TokenScope = {
  READ: 'READ',
  WRITE: 'WRITE',
} as const

export type TokenScope = (typeof TokenScope)[keyof typeof TokenScope]
