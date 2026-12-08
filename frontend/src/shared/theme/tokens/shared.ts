import { rem } from './types'

/** Geometry and typography shared by the light and dark schemes. */
export const sharedTokens = {
  '--app-font-sans': '"Geist", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  '--app-font-mono': '"JetBrains Mono", ui-monospace, "SFMono-Regular", Consolas, monospace',
  '--app-type-body-size': rem(14),
  '--app-type-body-line': rem(20),
  '--app-type-field-touch-size': rem(16),
  '--app-type-heading-weight': '600',
  '--app-type-title-size': rem(24),
  '--app-type-title-line': rem(30),
  '--app-type-subtitle-size': rem(20),
  '--app-type-panel-size': rem(16),
  '--app-size-auth-card': rem(460),
  '--app-type-button-weight': '500',
  '--app-type-button-size': 'var(--app-type-body-size)',
  '--app-type-button-touch-size': rem(15),
  '--app-opacity-disabled': '0.5',
  '--app-size-control-compact': rem(32),
  '--app-size-control-desktop': rem(36),
  '--app-size-control-touch': rem(44),
  '--app-radius-control': rem(5),
  '--app-radius-card': rem(8),
  // List cards, dialogs and bottom sheets of the stage 2a mockups.
  '--app-radius-panel': rem(10),
  '--app-radius-dialog': rem(12),
  '--app-radius-sheet': rem(16),
  // The smallest height of a control that opts into the touch target: nothing
  // with a precise pointer, 44 px on a phone or touch screen (base.css).
  '--app-size-hit-min': '0rem',
} as const
