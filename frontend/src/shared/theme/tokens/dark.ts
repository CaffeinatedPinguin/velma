/** Dark scheme colours (docs/specs/theme.md, section 1). */
export const darkTokens = {
  '--app-color-page': '#121316',
  '--app-color-surface': '#1B1B1F',
  '--app-color-surface-sidebar': '#18191D',
  '--app-color-text-heading': '#EDEDF1',
  '--app-color-text-body': '#C6C6CE',
  '--app-color-text-muted': '#93939F',
  '--app-color-border-soft': '#2D2D34',
  '--app-color-border-default': '#74747F',
  '--app-color-accent': '#7367F0',
  '--app-color-accent-text': '#8E84F5',
  '--app-color-primary': '#665AD8',
  '--app-color-on-primary': '#FFFFFF',
  '--app-color-selected':
    'color-mix(in srgb, var(--app-color-accent) 12%, var(--app-color-surface))',
  '--app-color-danger': '#FF8586',
  '--app-color-danger-bg': 'color-mix(in srgb, #F43F5E 16%, var(--app-color-surface))',
  '--app-color-warning-text': '#F59E0B',
  '--app-color-warning-bg': 'color-mix(in srgb, #F59E0B 16%, var(--app-color-surface))',
  '--app-color-focus': '#8E84F5',
  '--app-color-scrim': 'rgba(0,0,0,.56)',
} as const
