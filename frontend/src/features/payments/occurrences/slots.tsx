import type { ReactElement } from 'react'

/**
 * The place of the payment attachments, above the footer of the details (mockup
 * 5a). The attachment API of payments arrives with the settle session round; until
 * then nothing is drawn here. Render `<AttachmentsSlot occurrenceId=... />` once the
 * API exists and keep this one place.
 */
export function AttachmentsSlot(props: { readonly occurrenceId: string }): ReactElement | null {
  void props.occurrenceId
  return null
}

/**
 * The place of "Przypomnij później" in the occurrence menu (and of "Zmień" and
 * "Anuluj przypomnienie" after it). The reminder API arrives next round; until then
 * the menu has no such item.
 */
export function ReminderMenuSlot(props: { readonly occurrenceId: string }): ReactElement | null {
  void props.occurrenceId
  return null
}
