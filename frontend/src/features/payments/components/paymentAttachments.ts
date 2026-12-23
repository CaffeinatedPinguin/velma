/** The files of a payment: PDF and JPEG, PNG and WEBP images (the server checks the content too). */
export const PAYMENT_FILE_TYPES: readonly string[] = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]

/** Which owner the files belong to; the two have their own routes and caches. */
export const AttachmentOwner = { OCCURRENCE: 'occurrence', SERVICE: 'service' } as const
export type AttachmentOwner = (typeof AttachmentOwner)[keyof typeof AttachmentOwner]
