import { Radio } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import type { CSSProperties, ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagColor } from '../../../../shared/api/generated/enums'
import { TAG_COLORS, TAG_NO_COLOR, tagColorToken } from '../../model'
import type { TagColorChoice } from '../../model'
import styles from '../../tags.module.css'

function swatchStyle(color: TagColor): CSSProperties {
  return { '--tag-swatch': tagColorToken(color) } as CSSProperties
}

interface ColorChoiceProps {
  readonly color: TagColor
  readonly selected: boolean
}

function ColorChoice({ color, selected }: ColorChoiceProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Radio.Card
      value={color}
      withBorder={false}
      className={styles.swatch}
      style={swatchStyle(color)}
      aria-label={t(`tags.colors.${color.toLowerCase()}`)}
    >
      {selected ? <IconCheck className={styles.check} aria-hidden /> : null}
    </Radio.Card>
  )
}

function NoColorChoice({ selected }: { readonly selected: boolean }): ReactElement {
  const { t } = useTranslation()

  return (
    <Radio.Card
      value={TAG_NO_COLOR}
      withBorder={false}
      className={styles.swatch}
      mod={{ 'no-color': true }}
      aria-label={t('tags.colors.none')}
    >
      {selected ? (
        <IconCheck className={styles.check} aria-hidden />
      ) : (
        <span>{t('tags.colors.none')}</span>
      )}
    </Radio.Card>
  )
}

interface TagColorPaletteProps {
  readonly value: TagColor | null
  readonly onChange: (value: TagColor | null) => void
}

// Radio.Card brings the radio role, aria-checked and arrow-key navigation from
// Mantine; the check mark makes the selection visible without relying on colour
// alone (theme.md, section 1a).
export function TagColorPalette({ value, onChange }: TagColorPaletteProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Radio.Group
      name="tagColor"
      label={t('tags.colorLabel')}
      value={value ?? TAG_NO_COLOR}
      onChange={(next: TagColorChoice) => {
        onChange(next === TAG_NO_COLOR ? null : next)
      }}
    >
      <div className={styles.palette}>
        {TAG_COLORS.map((color) => (
          <ColorChoice key={color} color={color} selected={value === color} />
        ))}
        <NoColorChoice selected={value === null} />
      </div>
    </Radio.Group>
  )
}
