/** Light scheme colours (docs/specs/theme.md, section 1). */
export const lightTokens = {
  '--app-color-page': '#F6F6F8',
  '--app-color-surface': '#FFFFFF',
  '--app-color-surface-sidebar': '#FBFBFC',
  '--app-color-text-heading': '#1C1C23',
  '--app-color-text-body': '#3D3D48',
  '--app-color-text-muted': '#62626F',
  '--app-color-border-soft': '#E3E3E9',
  '--app-color-border-default': '#8A8A97',
  '--app-color-accent': '#7367F0',
  '--app-color-accent-text': '#5B4FD3',
  '--app-color-primary': '#665AD8',
  '--app-color-on-primary': '#FFFFFF',
  '--app-color-selected':
    'color-mix(in srgb, var(--app-color-accent) 8%, var(--app-color-surface))',
  '--app-color-danger': '#B22F31',
  '--app-color-danger-bg': '#FEE2E2',
  '--app-color-warning-text': '#854D0E',
  '--app-color-warning-bg': '#FEF3C7',
  '--app-color-focus': '#5B4FD3',
  '--app-color-scrim': 'rgba(16,16,24,.32)',
} as const
