import { Button, Menu, Stack, Text, Tooltip } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconCheck, IconList, IconTag } from '@tabler/icons-react'
import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
import { forwardRef } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTE_REQUEST_TAG_IDS_MAX_ITEMS } from '../../../shared/api/generated/limits'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter, inspectorStyles, TOOLTIP_EVENTS } from '../../../shared/ui'
import { TagPicker } from '../../tags'
import { useNoteLists, useNoteTags } from '../api/notes.queries'
import { sortNoteLists } from '../model'
import type { NoteEditorModel } from './useNoteEditor'

const ICON_SIZE = '1rem'

const PropertyKind = { LIST: 'list', TAGS: 'tags' } as const

type PropertyKind = (typeof PropertyKind)[keyof typeof PropertyKind]

interface PropertyButtonProps extends ComponentPropsWithoutRef<'button'> {
  readonly property: PropertyKind
  readonly icon: ReactNode
  readonly label: string
  readonly text: string | null
}

/** One chip of the property bar: the icon, and the value once it is set. */
const PropertyButton = forwardRef<HTMLButtonElement, PropertyButtonProps>(function PropertyButton(
  { property, icon, label, text, ...rest },
  ref,
): ReactElement {
  const { t } = useTranslation()
  const full = `${label}: ${text ?? t('notes.editor.none')}`

  return (
    <Tooltip label={full} events={TOOLTIP_EVENTS} withArrow>
      <button
        {...rest}
        ref={ref}
        type="button"
        className={inspectorStyles.propertyButton}
        data-property={property}
        data-set={text !== null}
        aria-label={full}
      >
        <span className={inspectorStyles.propertyIcon}>{icon}</span>
        {text === null ? null : <span className={inspectorStyles.propertyText}>{text}</span>}
      </button>
    </Tooltip>
  )
})

interface PropertyProps {
  readonly model: NoteEditorModel
  readonly disabled: boolean
}

interface ListChoiceProps extends PropertyProps {
  readonly name: string
}

/** The menu of the lists; picking one changes only the draft. */
function ListChoice({ model, name, disabled }: ListChoiceProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const options = [
    { id: null, name: t('notes.detail.inboxName') },
    ...sortNoteLists(lists.data ?? []).map((list) => ({ id: list.id, name: list.name })),
  ]

  return (
    <Menu withinPortal position="top-start">
      <Menu.Target>
        <PropertyButton
          property={PropertyKind.LIST}
          icon={<IconList size={ICON_SIZE} aria-hidden />}
          label={t('notes.editor.listLabel')}
          text={name}
          disabled={disabled}
        />
      </Menu.Target>
      <Menu.Dropdown>
        {options.map((option) => (
          <Menu.Item
            key={option.id ?? ''}
            rightSection={
              option.id === model.listId ? <IconCheck size={ICON_SIZE} aria-hidden /> : null
            }
            onClick={() => {
              model.setListId(option.id)
            }}
          >
            {option.name}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

/** The chosen list belongs to the draft, so it is saved with "Zapisz". */
function ListProperty({ model, disabled }: PropertyProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const name =
    lists.data?.find((list) => list.id === model.listId)?.name ?? t('notes.detail.inboxName')

  return <ListChoice model={model} name={name} disabled={disabled} />
}

function TagsProperty({ model, disabled }: PropertyProps): ReactElement {
  const { t } = useTranslation()
  const [opened, { open, close }] = useDisclosure(false)
  const tags = useNoteTags()
  const names = (tags.data ?? [])
    .filter((tag) => model.values.tagIds.includes(tag.id))
    .map((tag) => tag.name)

  return (
    <>
      <PropertyButton
        property={PropertyKind.TAGS}
        icon={<IconTag size={ICON_SIZE} aria-hidden />}
        label={t('notes.editor.tagsLabel')}
        text={names.length === 0 ? null : names.join(', ')}
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={open}
      />
      {opened ? (
        <AppDialog title={t('notes.editor.tagsLabel')} onClose={close} compact>
          <Stack gap="md">
            <TagPicker
              label={t('notes.editor.tagsLabel')}
              value={[...model.values.tagIds]}
              onChange={model.setTagIds}
            />
            <DialogFooter>
              <Button onClick={close}>{t('notes.editor.done')}</Button>
            </DialogFooter>
          </Stack>
        </AppDialog>
      ) : null}
    </>
  )
}

export function NoteEditorProperties({
  model,
  note,
}: {
  readonly model: NoteEditorModel
  readonly note: NoteResponse | null
}): ReactElement {
  const { t } = useTranslation()
  const disabled = note?.archived === true || model.pending

  return (
    <>
      <div className={inspectorStyles.propertyBar}>
        <ListProperty model={model} disabled={disabled} />
        <TagsProperty model={model} disabled={disabled} />
      </div>
      {model.errors.tags === null ? null : (
        <Text size="sm" c="red" px="md">
          {t('notes.editor.errors.tagsTooMany', { max: NOTE_REQUEST_TAG_IDS_MAX_ITEMS })}
        </Text>
      )}
    </>
  )
}
