// The smallest comfortable touch target (44 px at the root size, ADR 0009).
export const TOUCH_TARGET_REM = '2.75rem'

/** The one mobile breakpoint shared by the shell and the dialog/sheet switch (ADR 0008). */
export const MOBILE_QUERY = '(max-width: 47.99em)'

/** A tooltip opens on hover and on keyboard focus, but not on a touch tap. */
export const TOOLTIP_EVENTS = { hover: true, focus: true, touch: false } as const

/** A phone bottom sheet keeps its content height, up to the screen, then scrolls (ADR 0008). */
export const SHEET_CONTENT_STYLES = { content: { height: 'auto' } } as const
