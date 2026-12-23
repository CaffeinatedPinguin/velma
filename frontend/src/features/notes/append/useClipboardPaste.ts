import { useState } from 'react'

export interface ClipboardPaste {
  /** The translation key of the last failure, if any. */
  readonly error: string | null
  readonly paste: () => void
}

/** Reading needs a secure context and browser support; neither is a given. */
export function canReadClipboard(): boolean {
  const clipboard = navigator.clipboard as Partial<Clipboard> | undefined

  return typeof clipboard?.readText === 'function'
}

/** Reads the clipboard once and hands over a text worth appending. */
export function useClipboardPaste(onText: (text: string) => void): ClipboardPaste {
  const [error, setError] = useState<string | null>(null)
  const read = async (): Promise<void> => {
    setError(null)
    try {
      const text = await navigator.clipboard.readText()

      if (text.trim() === '') {
        setError('notes.append.pasteEmpty')

        return
      }

      onText(text)
    } catch {
      // The person or the browser refused the access.
      setError('notes.append.pasteBlocked')
    }
  }

  return {
    error,
    paste: () => {
      void read()
    },
  }
}
