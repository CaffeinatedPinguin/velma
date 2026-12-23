import { useState } from 'react'
import { isAcceptedFile } from './attachments'
import type { AttachmentTypeRule } from './attachments'

export interface AllowedTypes {
  /** The `accept` attribute of the file picker; undefined offers every file. */
  readonly accept: string | undefined
  readonly hint: string | undefined
  /** The message of the last refused file, until the next one is chosen. */
  readonly refused: string | null
  /** Sends the file on when its type is accepted, otherwise refuses it. */
  readonly choose: (file: File, send: (file: File) => void) => void
}

/** The type rule of the attachments of one owner: filters a chosen file before it is sent. */
export function useAllowedTypes(rule: AttachmentTypeRule | undefined): AllowedTypes {
  const [refused, setRefused] = useState<string | null>(null)

  return {
    accept: rule === undefined ? undefined : rule.accept.join(','),
    hint: rule?.hint,
    refused,
    choose: (file, send) => {
      if (rule !== undefined && !isAcceptedFile(file, rule.accept)) {
        setRefused(rule.rejected)

        return
      }

      setRefused(null)
      send(file)
    },
  }
}
