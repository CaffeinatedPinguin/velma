import type { ReactElement } from 'react'

/**
 * The place of the payment attachments, above the footer of the details (mockup
 * 5a). The attachment API of payments arrives with the settle session round; until
 * then nothing is drawn here. Render the attachments here once the API exists.
 */
export function AttachmentsSlot(): ReactElement | null {
  return null
}

/**
 * The place of "Przypomnij później" in the occurrence menu (and of "Zmień" and
 * "Anuluj przypomnienie" after it). The reminder API arrives next round; until then
 * the menu has no such item.
 */
export function ReminderMenuSlot(): ReactElement | null {
  return null
}
