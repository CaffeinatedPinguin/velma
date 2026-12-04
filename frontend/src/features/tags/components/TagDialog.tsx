import { Drawer, Modal } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { MOBILE_QUERY } from '../model'

interface TagDialogProps {
  readonly title: string
  readonly onClose: () => void
  readonly children: ReactNode
}

// One owner of the desktop dialog / phone bottom sheet switch (ADR 0008);
// callers keep their draft above this component, so a viewport change loses
// nothing. It is mounted only while open.
export function TagDialog({ title, onClose, children }: TagDialogProps): ReactElement {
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
      >
        {children}
      </Drawer>
    )
  }

  return (
    <Modal opened onClose={onClose} title={title} closeButtonProps={closeButtonProps} centered>
      {children}
    </Modal>
  )
}
