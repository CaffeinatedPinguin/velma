import { useAttachmentOperations } from '../../../shared/ui'
import type { AttachmentOperations, AttachmentScope } from '../../../shared/ui'

const NOTE_ATTACHMENTS: AttachmentScope = {
  list: 'listNoteAttachments',
  upload: 'uploadNoteAttachment',
  remove: 'deleteNoteAttachment',
  cacheKey: ['notes', 'attachments'],
}

export function useNoteAttachmentOperations(noteId: string): AttachmentOperations {
  return useAttachmentOperations(NOTE_ATTACHMENTS, noteId)
}
