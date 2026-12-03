import {
  createTheme,
  defaultCssVariablesResolver,
  type CSSVariablesResolver,
  type MantineColorsTuple,
  type MantineThemeOverride,
} from '@mantine/core'
import { appTokens } from '../tokens'
import type { TokenMap } from '../tokens/types'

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

const theme: MantineThemeOverride = createTheme({
  fontFamily: 'var(--app-font-sans)',
  fontFamilyMonospace: 'var(--app-font-mono)',
  headings: {
    fontFamily: 'var(--app-font-sans)',
    fontWeight: 'var(--app-type-heading-weight)',
  },
  fontSizes: {
    xs: '0.75rem',
    sm: 'var(--app-type-body-size)',
    md: 'var(--app-type-body-size)',
    lg: '1rem',
    xl: '1.125rem',
  },
  colors: { brand: BRAND_COLORS },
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
    Button: {
      defaultProps: { size: 'sm' },
      styles: {
        root: {
          '--button-height-xs': 'var(--app-size-control-compact)',
          '--button-height-sm': 'var(--app-size-control-desktop)',
          '--button-height-md': 'var(--app-size-control-desktop)',
          '--button-height-lg': 'var(--app-size-control-touch)',
          '--button-height-xl': 'var(--app-size-control-touch)',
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
  '--mantine-color-default-hover': 'var(--app-color-selected)',
  '--mantine-color-default-color': 'var(--app-color-text-heading)',
  '--mantine-color-default-border': 'var(--app-color-border-default)',
  '--mantine-color-error': 'var(--app-color-danger)',
  '--mantine-color-placeholder': 'var(--app-color-text-muted)',
  '--mantine-color-disabled': 'var(--app-color-surface)',
  '--mantine-color-disabled-color': 'var(--app-color-text-muted)',
  '--mantine-color-disabled-border': 'var(--app-color-border-soft)',
  '--mantine-primary-color-filled': 'var(--app-color-primary)',
  '--mantine-primary-color-light': 'var(--app-color-selected)',
  '--mantine-primary-color-light-color': 'var(--app-color-accent-text)',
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
