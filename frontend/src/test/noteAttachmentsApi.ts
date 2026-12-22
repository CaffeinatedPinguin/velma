import type { NoteAttachmentResponse } from '../shared/api/generated/types'
import type { ApiResponder } from './apiAdapter'
import { createOwnerAttachmentApi } from './attachmentsApi'
import type { AttachmentApi } from './attachmentsApi'
import { NOTES_PATH } from './notesApi'

export { ATTACHMENT_1, ATTACHMENT_2, FILES_PATH, UPLOADED_ATTACHMENT } from './attachmentsApi'
export type { AttachmentApi } from './attachmentsApi'

/** The attachments API of the notes; the mock itself is shared with the tasks. */
export function createAttachmentApi(
  base: ApiResponder,
  initial: Readonly<Record<string, readonly NoteAttachmentResponse[]>> = {},
): AttachmentApi {
  return createOwnerAttachmentApi(base, NOTES_PATH, initial)
}
