import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { PaymentSettingsResponse } from '../../../shared/api/generated/types'
import { useSavePaymentSettings } from './api/settings.queries'
import { draftFromSettings, invalidRules, isSettingsDirty, toSettingsRequest } from './model'
import type { RuleDraft, RuleKey, SettingsDraft } from './model'

export interface SettingsDraftModel {
  readonly draft: SettingsDraft
  readonly invalid: ReadonlySet<RuleKey>
  readonly dirty: boolean
  readonly saving: boolean
  readonly saveFailed: boolean
  readonly saved: boolean
  readonly change: (key: RuleKey, patch: Partial<RuleDraft>) => void
  readonly cancel: () => void
  readonly submit: () => void
}

/** The draft starts from the stored settings and follows a change of them while it is untouched. */
function useFollowingDraft(
  settings: PaymentSettingsResponse,
): [SettingsDraft, Dispatch<SetStateAction<SettingsDraft>>] {
  const [draft, setDraft] = useState<SettingsDraft>(() => draftFromSettings(settings))
  const [seen, setSeen] = useState(settings)

  if (seen !== settings) {
    setSeen(settings)
    if (!isSettingsDirty(draft, draftFromSettings(seen))) {
      setDraft(draftFromSettings(settings))
    }
  }

  return [draft, setDraft]
}

/** The draft of the card above the stored settings; saving follows the other cards: one footer. */
export function useSettingsDraft(settings: PaymentSettingsResponse): SettingsDraftModel {
  const base = draftFromSettings(settings)
  const [draft, setDraft] = useFollowingDraft(settings)
  const [saved, setSaved] = useState(false)
  const save = useSavePaymentSettings()
  const invalid = invalidRules(draft)

  return {
    draft,
    invalid,
    dirty: isSettingsDirty(draft, base),
    saving: save.isPending,
    saveFailed: save.isError,
    saved,
    change: (key, patch) => {
      setSaved(false)
      save.reset()
      setDraft((current) => ({ ...current, [key]: { ...current[key], ...patch } }))
    },
    cancel: () => {
      setDraft(base)
      setSaved(false)
      save.reset()
    },
    submit: () => {
      if (invalid.size === 0) {
        save.mutate(toSettingsRequest(draft, base), {
          onSuccess: () => {
            setSaved(true)
          },
        })
      }
    },
  }
}
