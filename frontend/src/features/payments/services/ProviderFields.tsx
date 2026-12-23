import { Stack, TextInput } from '@mantine/core'
import type { HTMLAttributes, ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { FIELD_STYLES } from './fieldStyles'
import type { ServiceFormModel } from './useServiceForm'
import { PROVIDER_LIMITS, ServiceField } from './validation'

/** The provider and transfer fields in the order of the mockup; each is a text of the draft. */
const PROVIDER_FIELDS = [
  ServiceField.URL,
  ServiceField.LOGIN,
  ServiceField.CUSTOMER_NUMBER,
  ServiceField.PHONE,
  ServiceField.RECIPIENT,
  ServiceField.ACCOUNT_NUMBER,
  ServiceField.TRANSFER_TITLE,
] as const

type InputMode = HTMLAttributes<HTMLInputElement>['inputMode']

function inputModeOf(field: (typeof PROVIDER_FIELDS)[number]): InputMode {
  if (field === ServiceField.URL) {
    return 'url'
  }

  return field === ServiceField.PHONE ? 'tel' : 'text'
}

/** The "Dostawca i przelew" tab. */
export function ProviderFields({ model }: { readonly model: ServiceFormModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm">
      {PROVIDER_FIELDS.map((field) => (
        <TextInput
          key={field}
          label={t(`payments.services.field.${field}`)}
          value={model.draft[field]}
          inputMode={inputModeOf(field)}
          autoComplete="off"
          maxLength={PROVIDER_LIMITS[field] + 1}
          error={model.message(field)}
          styles={FIELD_STYLES}
          onChange={(event) => {
            model.change({ [field]: event.currentTarget.value })
          }}
          onBlur={() => {
            model.touch(field)
          }}
        />
      ))}
    </Stack>
  )
}
