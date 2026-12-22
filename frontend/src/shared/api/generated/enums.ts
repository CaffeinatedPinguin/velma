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
  NOTE_CONTENT_INVALID: 'note_content_invalid',
  NOTE_FLAGS_INVALID: 'note_flags_invalid',
  NOTE_LIST_NAME_INVALID: 'note_list_name_invalid',
  NOTE_LIST_NOT_EMPTY: 'note_list_not_empty',
  NOTE_LIST_NOT_FOUND: 'note_list_not_found',
  NOTE_LIST_POSITION_INVALID: 'note_list_position_invalid',
  NOTE_NOT_FOUND: 'note_not_found',
  NOTE_TAGS_INVALID: 'note_tags_invalid',
  NOTE_TITLE_INVALID: 'note_title_invalid',
  NOTIFICATION_ENCRYPTION_UNAVAILABLE: 'notification_encryption_unavailable',
  OCCURRENCE_NOT_IN_SERIES: 'occurrence_not_in_series',
  OCCURRENCE_STATUS_INVALID: 'occurrence_status_invalid',
  PASSWORD_CHANGE_REQUIRED: 'password_change_required',
  PASSWORD_MISMATCH: 'password_mismatch',
  PAYLOAD_TOO_LARGE: 'payload_too_large',
  PAYMENT_METHOD_EXPIRY_INCOMPLETE: 'payment_method_expiry_incomplete',
  PAYMENT_METHOD_FIELD_NOT_ALLOWED: 'payment_method_field_not_allowed',
  PAYMENT_METHOD_IN_USE: 'payment_method_in_use',
  PAYMENT_METHOD_NAME_INVALID: 'payment_method_name_invalid',
  PAYMENT_METHOD_NOT_FOUND: 'payment_method_not_found',
  PAYMENT_REMINDER_OVERRIDE_INVALID: 'payment_reminder_override_invalid',
  PUSHOVER_NOT_CONFIGURED: 'pushover_not_configured',
  PUSHOVER_TEST_FAILED: 'pushover_test_failed',
  RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE: 'recurrence_not_allowed_for_multi_day_range',
  RECURRENCE_REQUIRES_SCHEDULE: 'recurrence_requires_schedule',
  RECURRENCE_WEEKDAYS_ANCHOR_INVALID: 'recurrence_weekdays_anchor_invalid',
  REMINDER_NOT_ALLOWED_FOR_RANGE: 'reminder_not_allowed_for_range',
  REMINDER_REQUIRES_SCHEDULE: 'reminder_requires_schedule',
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
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

export const Language = {
  EN: 'EN',
  PL: 'PL',
} as const

export type Language = (typeof Language)[keyof typeof Language]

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
