import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Attachments, useAttachmentOperations } from '../../../shared/ui'
import type { AttachmentScope, AttachmentTypeRule } from '../../../shared/ui'
import { AttachmentOwner, PAYMENT_FILE_TYPES } from './paymentAttachments'
import { paymentsQueryKey } from '../methods/api/methods.queries'

const OCCURRENCE_ATTACHMENTS: AttachmentScope = {
  list: 'listPaymentOccurrenceAttachments',
  upload: 'uploadPaymentOccurrenceAttachment',
  remove: 'deletePaymentOccurrenceAttachment',
  cacheKey: [...paymentsQueryKey, 'attachments', 'occurrence'],
}

const SERVICE_ATTACHMENTS: AttachmentScope = {
  list: 'listPaymentServiceAttachments',
  upload: 'uploadPaymentServiceAttachment',
  remove: 'deletePaymentServiceAttachment',
  cacheKey: [...paymentsQueryKey, 'attachments', 'service'],
}

interface PaymentAttachmentsProps {
  readonly owner: AttachmentOwner
  readonly ownerId: string
}

/** The attachments of an occurrence or of a service, with the allowed types in words. */
export function PaymentAttachments({ owner, ownerId }: PaymentAttachmentsProps): ReactElement {
  const { t } = useTranslation()
  const scope = owner === AttachmentOwner.SERVICE ? SERVICE_ATTACHMENTS : OCCURRENCE_ATTACHMENTS
  const operations = useAttachmentOperations(scope, ownerId)
  const types: AttachmentTypeRule = {
    accept: PAYMENT_FILE_TYPES,
    hint: t('payments.shared.fileTypes'),
    rejected: t('payments.shared.fileTypeRejected'),
  }

  return <Attachments operations={operations} types={types} />
}
