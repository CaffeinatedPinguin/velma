export const RowMarkTone = {
  DANGER: 'danger',
  WARNING: 'warning',
} as const

export type RowMarkTone = (typeof RowMarkTone)[keyof typeof RowMarkTone]
