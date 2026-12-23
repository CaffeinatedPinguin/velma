// The smallest comfortable touch target (ADR 0009): 44 px on a phone or a touch
// screen and no minimum with a precise pointer (theme/base.css).
export const TOUCH_TARGET_REM = 'var(--app-size-hit-min)'

/** The height of a standalone control: visible with any pointer, 44 px on touch. */
export const CONTROL_SIZE_REM = 'var(--app-size-control-desktop)'

/** The one mobile breakpoint shared by the shell and the dialog/sheet switch (ADR 0008). */
export const MOBILE_QUERY = '(max-width: 47.99em)'

/** A tooltip opens on hover and on keyboard focus, but not on a touch tap. */
export const TOOLTIP_EVENTS = { hover: true, focus: true, touch: false } as const

/** A phone bottom sheet keeps its content height, up to the screen, then scrolls (ADR 0008). */
export const SHEET_CONTENT_STYLES = { content: { height: 'auto' } } as const
