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

interface ListPropertyProps {
  readonly model: NoteEditorModel
  readonly note: NoteResponse | null
  readonly onMove: ((note: NoteResponse) => void) | undefined
}

interface ListChoiceProps {
  readonly model: NoteEditorModel
  readonly name: string
}

/** A new note picks its list here and saves it with the draft. */
function ListChoice({ model, name }: ListChoiceProps): ReactElement {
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

/** A stored note moves through the move dialog, at once. */
function ListProperty({ model, note, onMove }: ListPropertyProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const listId = note === null ? model.listId : (note.listId ?? null)
  const name = lists.data?.find((list) => list.id === listId)?.name ?? t('notes.detail.inboxName')
  if (note === null) {
    return <ListChoice model={model} name={name} />
  }
  return (
    <PropertyButton
      property={PropertyKind.LIST}
      icon={<IconList size={ICON_SIZE} aria-hidden />}
      label={t('notes.editor.listLabel')}
      text={name}
      disabled={note.archived || onMove === undefined}
      onClick={() => {
        onMove?.(note)
      }}
    />
  )
}

interface TagsPropertyProps {
  readonly model: NoteEditorModel
  readonly disabled: boolean
}

function TagsProperty({ model, disabled }: TagsPropertyProps): ReactElement {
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

export function NoteEditorProperties({ model, note, onMove }: ListPropertyProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <div className={inspectorStyles.propertyBar}>
        <ListProperty model={model} note={note} onMove={onMove} />
        <TagsProperty model={model} disabled={note?.archived === true || model.pending} />
      </div>
      {model.errors.tags === null ? null : (
        <Text size="sm" c="red" px="md">
          {t('notes.editor.errors.tagsTooMany', { max: NOTE_REQUEST_TAG_IDS_MAX_ITEMS })}
        </Text>
      )}
    </>
  )
}
