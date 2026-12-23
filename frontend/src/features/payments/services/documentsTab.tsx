import type { InspectorTab } from '../../../shared/ui'
import { ServiceTab } from './model'
import { PaymentAttachments } from '../components/PaymentAttachments'
import { AttachmentOwner } from '../components/paymentAttachments'

/** The "Dokumenty" tab of a service: its invoices and contracts, separate from the files of its payments. */
export function documentTab(serviceId: string, label: string): InspectorTab {
  return {
    value: ServiceTab.DOCUMENTS,
    label,
    panel: <PaymentAttachments owner={AttachmentOwner.SERVICE} ownerId={serviceId} />,
  }
}
