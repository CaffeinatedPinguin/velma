import { ModalBase, Stack, Text, UnstyledButton } from '@mantine/core'
import { useDrag } from '@mantine/hooks'
import { IconCheck } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './shell.module.css'

/** A drag on the sheet handle closes it after this downward travel. */
const SHEET_CLOSE_DRAG_PX = 64
const SHEET_DRAG_THRESHOLD_PX = 8

interface QuickAddTitleProps {
  readonly onClose: () => void
}

/**
 * The sheet header with its grab handle: dragging anywhere on the header (the
 * handle and the title, one 44 px tall row) down closes the sheet.
 */
function QuickAddTitle({ onClose }: QuickAddTitleProps): ReactElement {
  const { t } = useTranslation()
  const { ref } = useDrag<HTMLDivElement>(
    ({ last, canceled, movement }) => {
      if (last && !canceled && movement[1] >= SHEET_CLOSE_DRAG_PX) {
        onClose()
      }
    },
    { axis: 'y', threshold: SHEET_DRAG_THRESHOLD_PX },
  )
  return (
    <div ref={ref} className={styles.quickAddTitle} data-testid="quick-add-handle">
      <span className={styles.grabHandle} aria-hidden />
      <span className={styles.quickAddTitleText}>{t('shell.quickAdd')}</span>
    </div>
  )
}

interface QuickAddContentProps {
  readonly onClose: () => void
  readonly onTask: () => void
}

function QuickAddContent({ onClose, onTask }: QuickAddContentProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <QuickAddTitle onClose={onClose} />
      <Stack gap="sm" className={styles.sheet}>
        <UnstyledButton
          className={styles.addRow}
          onClick={() => {
            onTask()
            onClose()
          }}
        >
          <span className={styles.addRowIcon}>
            <IconCheck aria-hidden />
          </span>
          <Stack gap="0">
            <Text size="sm">{t('shell.addMenu.task')}</Text>
            <Text size="xs" c="dimmed">
              {t('shell.addMenu.taskHint')}
            </Text>
          </Stack>
        </UnstyledButton>
      </Stack>
    </>
  )
}

/** Remembers the opener and gives the focus back when the sheet dismisses. */
function useQuickAddFocus(opened: boolean): () => void {
  const returnFocus = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (opened) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
  }, [opened])
  return () => {
    returnFocus.current?.focus()
  }
}

export interface AddSheetProps {
  readonly opened: boolean
  readonly onClose: () => void
  readonly onTask: () => void
}

/**
 * The phone quick-add sheet above the bar; one entry until notes arrive. It is
 * deliberately not a modal: the bottom bar stays reachable by keyboard, so the
 * sheet traps no focus and announces itself with `aria-modal="false"` (ui-ux 6).
 */
export function AddSheet({ opened, onClose, onTask }: AddSheetProps): ReactElement {
  const { t } = useTranslation()
  const focusBack = useQuickAddFocus(opened)
  const dismiss = (): void => {
    onClose()
    // Mantine returns focus only when the focus trap is on, so the sheet does it itself.
    focusBack()
  }
  return (
    <ModalBase
      opened={opened}
      onClose={dismiss}
      trapFocus={false}
      closeOnEscape
      returnFocus={false}
    >
      {opened ? (
        <>
          <div
            className={styles.quickAddBackdrop}
            data-testid="quick-add-backdrop"
            aria-hidden
            onClick={dismiss}
          />
          <div
            role="dialog"
            aria-modal={false}
            aria-label={t('shell.quickAdd')}
            className={styles.quickAddSheet}
          >
            <QuickAddContent onClose={dismiss} onTask={onTask} />
          </div>
        </>
      ) : null}
    </ModalBase>
  )
}
