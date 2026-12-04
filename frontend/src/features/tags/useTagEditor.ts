import { useForm } from '@mantine/form'
import type { UseFormReturnType } from '@mantine/form'
import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiException, isNotFoundException } from '../../shared/api'
import type { TagRequest, TagResponse } from '../../shared/api/generated/types'
import { useCreateTag, useUpdateTag } from './api/tags.queries'
import { normalizeTagName, validateTagName } from './model'
import type { TagFormValues } from './model'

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

  return { saveError, submitting, submit, retry: submit }
}

interface TagEditorModel extends TagSaveModel {
  readonly form: UseFormReturnType<TagFormValues>
  readonly discardOpened: boolean
  readonly requestClose: () => void
  readonly dismissDiscard: () => void
}

export function useTagEditorModel(
  tag: TagResponse | null,
  tags: readonly TagResponse[],
  onClose: () => void,
  onMissing: () => void,
): TagEditorModel {
  const form = useForm<TagFormValues>({
    initialValues: { name: tag?.name ?? '', color: tag?.color ?? null },
    validate: { name: (value) => validateTagName(value, tags, tag?.id) },
    validateInputOnChange: true,
  })
  const save = useSaveTag(tag, form, onClose, onMissing)
  const [discardOpened, setDiscardOpened] = useState(false)

  return {
    ...save,
    form,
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
