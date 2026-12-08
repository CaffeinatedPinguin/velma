import { Drawer, Modal } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { MOBILE_QUERY, SHEET_CONTENT_STYLES } from './tokens'

const DIALOG_STYLES = {
  content: {
    background: 'var(--app-color-surface)',
  },
  header: { background: 'var(--app-color-surface)' },
  title: {
    fontWeight: 600,
    color: 'var(--app-color-text-heading)',
  },
} as const

function dialogStyles(isPhone: boolean) {
  if (!isPhone) {
    return DIALOG_STYLES
  }
  return {
    ...DIALOG_STYLES,
    content: { ...DIALOG_STYLES.content, height: SHEET_CONTENT_STYLES.content.height },
  }
}

interface AppDialogProps {
  readonly title: string
  readonly onClose: () => void
  readonly size?: string | undefined
  readonly withCloseButton?: boolean | undefined
  readonly contentClassName?: string | undefined
  readonly children: ReactNode
}

// One owner of the desktop dialog / phone bottom sheet switch (ADR 0008);
// callers keep their draft above this component, so a viewport change loses
// nothing. It is mounted only while open.
export function AppDialog(props: AppDialogProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const closeButtonProps = { 'aria-label': t('common.close') }
  const classNames = props.contentClassName === undefined ? {} : { content: props.contentClassName }

  if (isPhone) {
    return (
      <Drawer
        opened
        onClose={props.onClose}
        position="bottom"
        title={props.title}
        closeButtonProps={closeButtonProps}
        withCloseButton={props.withCloseButton ?? true}
        padding="md"
        classNames={classNames}
        styles={dialogStyles(isPhone)}
      >
        {props.children}
      </Drawer>
    )
  }

  return (
    <Modal
      opened
      onClose={props.onClose}
      title={props.title}
      closeButtonProps={closeButtonProps}
      withCloseButton={props.withCloseButton ?? true}
      centered
      classNames={classNames}
      styles={dialogStyles(isPhone)}
      {...(props.size === undefined ? {} : { size: props.size })}
    >
      {props.children}
    </Modal>
  )
}
