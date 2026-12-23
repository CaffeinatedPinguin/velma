import { IconX } from '@tabler/icons-react'
import type { ReactElement, ReactNode, SyntheticEvent } from 'react'
import { inspectorStyles, TooltipActionIcon, useOpenFocus } from '../../../shared/ui'
import styles from './occurrences.module.css'

interface PanelShellProps {
  /** The accessible name of the whole panel. */
  readonly label: string
  readonly title: string
  /** The line under the title; the status in words. */
  readonly status?: string | undefined
  /** Buttons between the title and the close button. */
  readonly actions?: ReactNode
  readonly closeLabel: string
  readonly onClose: () => void
  /** Makes the body and the footer one form. */
  readonly onSubmit?: (() => void) | undefined
  /** Between the header and the scroll area: a notice or an alert. */
  readonly notice?: ReactNode
  readonly footer?: ReactNode
  readonly children: ReactNode
}

function Body({ onSubmit, children }: Pick<PanelShellProps, 'onSubmit' | 'children'>): ReactElement {
  if (onSubmit === undefined) {
    return <div className={inspectorStyles.body}>{children}</div>
  }
  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    onSubmit()
  }
  return (
    <form className={inspectorStyles.body} onSubmit={submit} noValidate>
      {children}
    </form>
  )
}

/**
 * The frame of every occurrence panel: header with the title, the status in
 * words, actions and the close button, a scrolling body and a footer outside the
 * scroll. The host (the month view, the own screen) decides where it sits.
 */
export function PanelShell(props: PanelShellProps): ReactElement {
  const section = useOpenFocus()
  return (
    <section
      ref={section}
      tabIndex={-1}
      className={inspectorStyles.editor}
      aria-label={props.label}
    >
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h2 className={styles.headerTitle} title={props.title}>
            {props.title}
          </h2>
          {props.status === undefined ? null : (
            <span className={styles.headerStatus}>{props.status}</span>
          )}
        </div>
        {props.actions}
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          label={props.closeLabel}
          onClick={props.onClose}
        >
          <IconX size="1rem" aria-hidden />
        </TooltipActionIcon>
      </header>
      {props.notice}
      <Body onSubmit={props.onSubmit}>
        <div className={inspectorStyles.scroll}>{props.children}</div>
        {props.footer === undefined ? null : <div className={inspectorStyles.footer}>{props.footer}</div>}
      </Body>
    </section>
  )
}
