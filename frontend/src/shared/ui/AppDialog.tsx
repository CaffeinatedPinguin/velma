import { Drawer, Modal } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { MOBILE_QUERY, SHEET_CONTENT_STYLES } from './tokens'

interface AppDialogProps {
  readonly title: string
  readonly onClose: () => void
  readonly size?: string | undefined
  readonly children: ReactNode
}

// One owner of the desktop dialog / phone bottom sheet switch (ADR 0008);
// callers keep their draft above this component, so a viewport change loses
// nothing. It is mounted only while open.
export function AppDialog({ title, onClose, size, children }: AppDialogProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const closeButtonProps = { 'aria-label': t('common.close') }

  if (isPhone) {
    return (
      <Drawer
        opened
        onClose={onClose}
        position="bottom"
        title={title}
        closeButtonProps={closeButtonProps}
        padding="md"
        styles={SHEET_CONTENT_STYLES}
      >
        {children}
      </Drawer>
    )
  }

  return (
    <Modal
      opened
      onClose={onClose}
      title={title}
      closeButtonProps={closeButtonProps}
      centered
      {...(size === undefined ? {} : { size })}
    >
      {children}
    </Modal>
  )
}
