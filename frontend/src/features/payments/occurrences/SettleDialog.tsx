import { Button, Stack } from '@mantine/core'
import { IconCash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter, DiscardChangesDialog } from '../../../shared/ui'
import { SettleFailureAlert } from './FailureAlert'
import { SettleFields } from './SettleFields'
import type { PaymentOccurrence } from './state'
import { useDiscardGuard } from './useDiscardGuard'
import { useSettleForm } from './useSettleForm'

interface SettleDialogProps {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  readonly onClose: () => void
  /** The payment was settled; the dialog is done. */
  readonly onSettled: (occurrence: PaymentOccurrence) => void
  /** Somebody settled it first: the occurrence was reloaded, the dialog is done. */
  readonly onAlreadySettled: () => void
}

/** "Rozlicz": the settle fields in a dialog (a sheet on a phone). A changed draft asks once before it is dropped. */
export function SettleDialog(props: SettleDialogProps): ReactElement {
  const { t } = useTranslation()
  const model = useSettleForm(props)
  const guard = useDiscardGuard(model.dirty, props.onClose)
  const title = t('payments.occurrences.settle.title', { title: props.occurrence.title })

  return (
    <>
      <AppDialog title={title} onClose={guard.requestClose} icon={IconCash}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            model.submit()
          }}
        >
          <Stack gap="md">
            <SettleFields model={model} />
            {model.failure === null ? null : <SettleFailureAlert failure={model.failure} />}
            <DialogFooter>
              <Button variant="default" onClick={guard.requestClose}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={model.pending} disabled={model.pending}>
                {t('payments.occurrences.settle.submit')}
              </Button>
            </DialogFooter>
          </Stack>
        </form>
      </AppDialog>
      {guard.asking ? (
        <DiscardChangesDialog onCancel={guard.keepEditing} onDiscard={props.onClose} />
      ) : null}
    </>
  )
}
