import { rem } from './types'

/** Geometry and typography shared by the light and dark schemes. */
export const sharedTokens = {
  '--app-font-sans': '"Geist", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  '--app-font-mono': '"JetBrains Mono", ui-monospace, "SFMono-Regular", Consolas, monospace',
  '--app-type-body-size': rem(14),
  '--app-type-body-line': rem(20),
  '--app-type-field-touch-size': rem(16),
  '--app-type-heading-weight': '600',
  '--app-size-control-compact': rem(32),
  '--app-size-control-desktop': rem(36),
  '--app-size-control-touch': rem(44),
  '--app-radius-control': rem(5),
  '--app-radius-card': rem(8),
} as const
