/** Both nested panels choose either one value or a range. */
export const PanelMode = {
  SINGLE: 'single',
  RANGE: 'range',
} as const

export type PanelMode = (typeof PanelMode)[keyof typeof PanelMode]
