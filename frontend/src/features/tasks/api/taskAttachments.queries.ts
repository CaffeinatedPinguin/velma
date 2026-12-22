import { useAttachmentOperations } from '../../../shared/ui'
import type { AttachmentOperations, AttachmentScope } from '../../../shared/ui'

const TASK_ATTACHMENTS: AttachmentScope = {
  list: 'listTaskAttachments',
  upload: 'uploadTaskAttachment',
  remove: 'deleteTaskAttachment',
  cacheKey: ['tasks', 'attachments'],
}

export function useTaskAttachmentOperations(taskId: string): AttachmentOperations {
  return useAttachmentOperations(TASK_ATTACHMENTS, taskId)
}
