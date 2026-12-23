import { useForm } from '@mantine/form'
import type { UseFormReturnType } from '@mantine/form'
import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiException, isNotFoundException } from '../../../../shared/api'
import type { TagRequest, TagResponse } from '../../../../shared/api/generated/types'
import { useCreateTag, useUpdateTag } from '../../api/tags.queries'
import { normalizeTagName, validateTagName } from '../../model'
import type { TagFormValues } from '../../model'

interface TagSaveErrorModel {
  readonly saveError: string | null
  readonly handleError: (error: unknown) => void
  readonly clearError: () => void
}

function useTagSaveError(
  form: UseFormReturnType<TagFormValues>,
  onMissing: () => void,
): TagSaveErrorModel {
  const { t } = useTranslation()
  const [saveError, setSaveError] = useState<string | null>(null)

  return {
    saveError,
    handleError: (error) => {
      const exception = applyApiException(form, error)

      if (exception === null) {
        return
      }

      if (isNotFoundException(exception)) {
        onMissing()

        return
      }

      setSaveError(t('tags.saveError'))
    },
    clearError: () => {
      setSaveError(null)
    },
  }
}

interface TagSaveModel {
  readonly saveError: string | null
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly submit: (event?: SyntheticEvent<HTMLFormElement>) => void
  readonly retry: () => void
}

function useSaveTag(
  tag: TagResponse | null,
  form: UseFormReturnType<TagFormValues>,
  onClose: () => void,
  onMissing: () => void,
): TagSaveModel {
  const { saveError, handleError, clearError } = useTagSaveError(form, onMissing)
  const createTag = useCreateTag()
  const updateTag = useUpdateTag()
  // Enter can submit again before the pending mutation re-renders the disabled
  // button; one save in flight means one request.
  const submitting = createTag.isPending || updateTag.isPending

  const submit = form.onSubmit((values) => {
    if (submitting) {
      return
    }

    clearError()
    const request: TagRequest = { name: normalizeTagName(values.name), color: values.color }

    if (tag === null) {
      createTag.mutate(request, { onSuccess: onClose, onError: handleError })

      return
    }

    updateTag.mutate({ id: tag.id, request }, { onSuccess: onClose, onError: handleError })
  })

  // Mantine's own form state decides: a clean draft saves nothing, and neither
  // does an invalid one or one carrying a server error under the field.
  const canSubmit = form.isDirty() && form.isValid() && form.errors.name === undefined

  return { saveError, submitting, canSubmit, submit, retry: submit }
}

interface TagDiscardModel {
  readonly discardOpened: boolean
  readonly requestClose: () => void
  readonly dismissDiscard: () => void
}

function useDiscardConfirmation(
  form: UseFormReturnType<TagFormValues>,
  onClose: () => void,
): TagDiscardModel {
  const [discardOpened, setDiscardOpened] = useState(false)

  return {
    discardOpened,
    requestClose: () => {
      if (form.isDirty()) {
        setDiscardOpened(true)

        return
      }

      onClose()
    },
    dismissDiscard: () => {
      setDiscardOpened(false)
    },
  }
}

export interface TagEditorOptions {
  readonly tag: TagResponse | null
  readonly tags: readonly TagResponse[]
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly onDeleteRequest: (tag: TagResponse) => void
}

export interface TagEditorModel extends TagSaveModel, TagDiscardModel {
  readonly form: UseFormReturnType<TagFormValues>
  readonly isEditing: boolean
  readonly canDelete: boolean
  readonly requestDelete: () => void
}

export function useTagEditorModel(options: TagEditorOptions): TagEditorModel {
  const { tag, tags, onClose, onMissing, onDeleteRequest } = options
  const form = useForm<TagFormValues>({
    initialValues: { name: tag?.name ?? '', color: tag?.color ?? null },
    validate: { name: (value) => validateTagName(value, tags, tag?.id) },
    validateInputOnChange: true,
  })
  const save = useSaveTag(tag, form, onClose, onMissing)
  const discard = useDiscardConfirmation(form, onClose)

  return {
    ...save,
    ...discard,
    form,
    isEditing: tag !== null,
    canDelete: tag !== null,
    requestDelete: () => {
      if (tag !== null) {
        onDeleteRequest(tag)
      }
    },
  }
}
