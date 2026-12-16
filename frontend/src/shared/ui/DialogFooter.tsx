import type { ReactElement, ReactNode } from 'react'

interface DialogFooterProps {
  readonly className?: string | undefined
  readonly children: ReactNode
}

/** The action bar of a dialog with two choices; it spans the whole dialog. */
export function DialogFooter({ className, children }: DialogFooterProps): ReactElement {
  return <div className={`app-dialog-footer ${className ?? ''}`.trim()}>{children}</div>
}
