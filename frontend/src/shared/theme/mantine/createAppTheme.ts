import {
  createTheme,
  defaultCssVariablesResolver,
  type ButtonProps,
  type CSSVariablesResolver,
  type MantineColorsTuple,
  type MantineTheme,
  type MantineThemeOverride,
} from '@mantine/core'
import { appTokens } from '../tokens'
import type { TokenMap } from '../tokens/types'
import { rem } from '../tokens/types'

const BRAND_COLORS: MantineColorsTuple = [
  '#F1EFFE',
  '#E4E0FC',
  '#C9C2F8',
  '#ADA2F3',
  '#9184EF',
  '#7567EA',
  '#665AD8',
  '#554AC0',
  '#463DA6',
  '#37308C',
]

// The neutral palettes are built from the tokens, so no component falls back to
// Mantine's own greys.
const DARK_COLORS: MantineColorsTuple = [
  '#C6C6CE',
  '#B4B4BE',
  '#93939F',
  '#74747F',
  '#2D2D34',
  '#232328',
  '#1B1B1F',
  '#121316',
  '#0F1013',
  '#0B0C0E',
]

const GRAY_COLORS: MantineColorsTuple = [
  '#F6F6F8',
  '#F1F1F4',
  '#E9E9EE',
  '#E3E3E9',
  '#C9C9D1',
  '#8A8A97',
  '#62626F',
  '#3D3D48',
  '#2A2A33',
  '#1C1C23',
]

const theme: MantineThemeOverride = createTheme({
  fontFamily: 'var(--app-font-sans)',
  fontFamilyMonospace: 'var(--app-font-mono)',
  headings: {
    fontFamily: 'var(--app-font-sans)',
    fontWeight: 'var(--app-type-heading-weight)',
    // Page titles of docs/specs/screens: 24 px on desktop (tags, kanban), 20 px for
    // the login card, 16 px for panel headings.
    sizes: {
      h1: { fontSize: 'var(--app-type-title-size)', lineHeight: 'var(--app-type-title-line)' },
      h2: { fontSize: 'var(--app-type-subtitle-size)', lineHeight: rem(26) },
      h3: { fontSize: 'var(--app-type-panel-size)', lineHeight: rem(22) },
    },
  },
  fontSizes: {
    xs: '0.75rem',
    sm: 'var(--app-type-body-size)',
    md: 'var(--app-type-body-size)',
    lg: '1rem',
    xl: '1.125rem',
  },
  colors: { brand: BRAND_COLORS, dark: DARK_COLORS, gray: GRAY_COLORS },
  primaryColor: 'brand',
  primaryShade: { light: 6, dark: 6 },
  defaultRadius: 'md',
  radius: {
    md: 'var(--app-radius-control)',
    lg: 'var(--app-radius-card)',
  },
  white: '#FFFFFF',
  black: '#1C1C23',
  components: {
    Badge: { defaultProps: { variant: 'light' } },
    Card: { defaultProps: { radius: 'var(--app-radius-panel)' } },
    Switch: { defaultProps: { withThumbIndicator: false } },
    Alert: { defaultProps: { radius: 'lg' } },
    Button: {
      defaultProps: { size: 'sm' },
      styles: {
        root: {
          '--button-height-xs': 'var(--app-size-control-compact)',
          // Buttons are compact on a desktop (32 px); the touch media query in
          // base.css raises --app-size-control-compact to 44 px.
          '--button-height-sm': 'var(--app-size-control-compact)',
          '--button-height-md': 'var(--app-size-control-compact)',
          '--button-height-lg': 'var(--app-size-control-touch)',
          '--button-height-xl': 'var(--app-size-control-touch)',
          fontWeight: 'var(--app-type-button-weight)',
          fontSize: 'var(--app-type-button-size)',
        },
      },
      // The secondary button sits on the page with a transparent fill (docs/specs/screens);
      // the red filled button puts the on-danger text on the danger fill.
      vars: (_theme: MantineTheme, props: ButtonProps) => ({
        root: {
          ...(props.variant === 'default' ? { '--button-bg': 'transparent' } : {}),
          ...(props.color === 'red' && (props.variant ?? 'filled') === 'filled'
            ? { '--button-color': 'var(--app-color-on-danger)' }
            : {}),
        },
      }),
    },
    ActionIcon: {
      styles: {
        root: {
          '--ai-size-md': 'var(--app-size-control-compact)',
          '--ai-size-lg': 'var(--app-size-control-desktop)',
        },
      },
    },
    Input: {
      styles: {
        wrapper: {
          '--input-height-xs': 'var(--app-size-control-compact)',
          '--input-height-sm': 'var(--app-size-control-desktop)',
          '--input-height-md': 'var(--app-size-control-desktop)',
          '--input-height-lg': 'var(--app-size-control-touch)',
          '--input-height-xl': 'var(--app-size-control-touch)',
        },
      },
    },
  },
})

/** Mantine variables that have to follow the application tokens. */
const BRIDGE: TokenMap = {
  '--mantine-color-body': 'var(--app-color-page)',
  '--mantine-color-text': 'var(--app-color-text-body)',
  '--mantine-color-dimmed': 'var(--app-color-text-muted)',
  '--mantine-color-anchor': 'var(--app-color-accent-text)',
  '--mantine-color-default': 'var(--app-color-surface)',
  '--mantine-color-default-color': 'var(--app-color-text-heading)',
  // Secondary buttons and icon buttons keep the same quiet line as the fields.
  '--mantine-color-default-border': 'var(--app-color-border-soft)',
  '--mantine-color-error': 'var(--app-color-danger)',
  '--mantine-color-placeholder': 'var(--app-color-text-muted)',
  '--mantine-color-disabled': 'var(--app-color-surface)',
  '--mantine-color-disabled-color': 'var(--app-color-text-muted)',
  '--mantine-color-disabled-border': 'var(--app-color-border-soft)',
  '--mantine-primary-color-filled': 'var(--app-color-primary)',
  '--mantine-primary-color-light': 'var(--app-color-selected)',
  '--mantine-primary-color-light-color': 'var(--app-color-accent-text)',
  '--mantine-color-brand-filled-hover': 'var(--app-color-primary-hover)',
  '--mantine-color-brand-light-color': 'var(--app-color-accent-text)',
  '--mantine-color-brand-light-hover': 'var(--app-color-selected)',
  '--mantine-color-default-hover': 'var(--app-color-subtle)',
  '--mantine-color-gray-light-color': 'var(--app-color-text-body)',
  '--mantine-color-gray-light-hover': 'var(--app-color-selected)',
  '--mantine-color-red-filled': 'var(--app-color-danger)',
  '--mantine-color-red-filled-hover': 'var(--app-color-danger)',
  '--mantine-color-red-outline': 'var(--app-color-danger)',
  '--mantine-color-red-outline-hover': 'var(--app-color-danger-bg)',
}

/** Status palettes for the variants the app renders: Alert light and Button subtle. */
const STATUS_PALETTES: TokenMap = {
  '--mantine-color-red-light': 'var(--app-color-danger-bg)',
  '--mantine-color-red-light-hover': 'var(--app-color-danger-bg)',
  '--mantine-color-red-light-color': 'var(--app-color-danger)',
  '--mantine-color-yellow-light': 'var(--app-color-warning-bg)',
  '--mantine-color-yellow-light-color': 'var(--app-color-warning-text)',
}

const cssVariablesResolver: CSSVariablesResolver = (mantineTheme) => {
  const base = defaultCssVariablesResolver(mantineTheme)

  return {
    variables: { ...base.variables, ...appTokens.shared },
    light: { ...base.light, ...appTokens.light, ...BRIDGE, ...STATUS_PALETTES },
    dark: { ...base.dark, ...appTokens.dark, ...BRIDGE, ...STATUS_PALETTES },
  }
}

export interface AppTheme {
  readonly theme: MantineThemeOverride
  readonly cssVariablesResolver: CSSVariablesResolver
}

/** One brand, tokens from docs/specs/theme.md, no UI text in the theme. */
export function createAppTheme(): AppTheme {
  return { theme, cssVariablesResolver }
}
