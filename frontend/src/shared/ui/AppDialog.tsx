import { Drawer, Modal } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { Icon } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { MOBILE_QUERY, SHEET_CONTENT_STYLES } from './tokens'

interface AppDialogProps {
  readonly title: string
  readonly onClose: () => void
  readonly size?: string | undefined
  readonly withCloseButton?: boolean | undefined
  readonly contentClassName?: string | undefined
  /** The icon beside the title of a dialog with a header bar. */
  readonly icon?: Icon | undefined
  /** At most one action: an accent edge instead of the header and footer bars. */
  readonly compact?: boolean | undefined
  readonly children: ReactNode
}

function contentClass(props: AppDialogProps): string {
  const compact = props.compact === true ? 'app-dialog-compact' : undefined

  return [props.contentClassName, compact].filter((name) => name !== undefined).join(' ')
}

function DialogTitle({ icon: TitleIcon, title }: AppDialogProps): ReactNode {
  return TitleIcon === undefined ? (
    title
  ) : (
    <span className="app-dialog-title">
      <span title={title}>
        <TitleIcon size="1rem" aria-hidden />
      </span>
      {title}
    </span>
  )
}

// One owner of the desktop dialog / phone bottom sheet switch (ADR 0008);
// callers keep their draft above this component, so a viewport change loses
// nothing. It is mounted only while open.
export function AppDialog(props: AppDialogProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const shared = {
    opened: true,
    onClose: props.onClose,
    title: <DialogTitle {...props} />,
    closeButtonProps: { 'aria-label': t('common.close') },
    withCloseButton: props.withCloseButton ?? true,
    classNames: { content: contentClass(props) },
  }

  if (isPhone) {
    return (
      <Drawer {...shared} position="bottom" padding="md" styles={SHEET_CONTENT_STYLES}>
        {props.children}
      </Drawer>
    )
  }

  return (
    <Modal {...shared} centered {...(props.size === undefined ? {} : { size: props.size })}>
      {props.children}
    </Modal>
  )
}
