import { ModalBase, Stack, Text, UnstyledButton } from '@mantine/core'
import { useDrag } from '@mantine/hooks'
import { IconCheck, IconNote, IconPencil } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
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

interface QuickAddRowProps {
  readonly icon: ReactNode
  readonly title: string
  readonly hint: string
  readonly onClick: () => void
}

function QuickAddRow({ icon, title, hint, onClick }: QuickAddRowProps): ReactElement {
  return (
    <UnstyledButton className={styles.addRow} onClick={onClick}>
      <span className={styles.addRowIcon}>{icon}</span>
      <Stack gap="0">
        <Text size="sm">{title}</Text>
        <Text size="xs" c="dimmed">
          {hint}
        </Text>
      </Stack>
    </UnstyledButton>
  )
}

interface QuickAddRowsProps {
  readonly onClose: () => void
  readonly onTask: () => void
  readonly onNote: () => void
  readonly onAppendNote: () => void
}

function QuickAddRows(props: QuickAddRowsProps): ReactElement {
  const { t } = useTranslation()
  const run = (action: () => void): void => {
    action()
    props.onClose()
  }

  return (
    <>
      <QuickAddRow
        icon={<IconCheck aria-hidden />}
        title={t('shell.addMenu.task')}
        hint={t('shell.addMenu.taskHint')}
        onClick={() => {
          run(props.onTask)
        }}
      />
      <QuickAddRow
        icon={<IconNote aria-hidden />}
        title={t('shell.addMenu.note')}
        hint={t('shell.addMenu.noteHint')}
        onClick={() => {
          run(props.onNote)
        }}
      />
      <QuickAddRow
        icon={<IconPencil aria-hidden />}
        title={t('shell.addMenu.append')}
        hint={t('shell.addMenu.appendHint')}
        onClick={() => {
          run(props.onAppendNote)
        }}
      />
    </>
  )
}

interface QuickAddPanelProps {
  readonly opened: boolean
  readonly onClose: () => void
  readonly onTask: () => void
  readonly onNote: () => void
  readonly onAppendNote: () => void
}

interface QuickAddSheetBodyProps {
  readonly onClose: () => void
  readonly onTask: () => void
  readonly onNote: () => void
  readonly onAppendNote: () => void
}

function QuickAddSheetBody(props: QuickAddSheetBodyProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <div
        className={styles.quickAddBackdrop}
        data-testid="quick-add-backdrop"
        aria-hidden
        onClick={props.onClose}
      />
      <div
        role="dialog"
        aria-modal={false}
        aria-label={t('shell.quickAdd')}
        className={styles.quickAddSheet}
      >
        <QuickAddTitle onClose={props.onClose} />
        <Stack gap="sm" className={styles.sheet}>
          <QuickAddRows
            onClose={props.onClose}
            onTask={props.onTask}
            onNote={props.onNote}
            onAppendNote={props.onAppendNote}
          />
        </Stack>
      </div>
    </>
  )
}

function QuickAddPanel({
  opened,
  onClose,
  onTask,
  onNote,
  onAppendNote,
}: QuickAddPanelProps): ReactElement {
  return (
    <ModalBase
      opened={opened}
      onClose={onClose}
      trapFocus={false}
      closeOnEscape
      returnFocus={false}
    >
      {opened ? (
        <QuickAddSheetBody
          onClose={onClose}
          onTask={onTask}
          onNote={onNote}
          onAppendNote={onAppendNote}
        />
      ) : null}
    </ModalBase>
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
  readonly onNote: () => void
  readonly onAppendNote: () => void
}

/**
 * The phone quick-add sheet above the bar. It is deliberately not a modal:
 * the bottom bar stays reachable by keyboard, so the sheet traps no focus and
 * announces itself with `aria-modal="false"` (ui-ux 6).
 */
export function AddSheet({ opened, onClose, ...actions }: AddSheetProps): ReactElement {
  const focusBack = useQuickAddFocus(opened)
  const dismiss = (): void => {
    onClose()
    // Mantine returns focus only when the focus trap is on, so the sheet does it itself.
    focusBack()
  }

  return <QuickAddPanel opened={opened} onClose={dismiss} {...actions} />
}
