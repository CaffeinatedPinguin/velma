// The shell geometry from the accepted mockup: a 240 px sidebar on a 16 px root
// font, a 56 px top bar and a 72 px phone bottom bar (values kept in rem because
// application code may not use px, ADR 0009). The phone footer height includes
// the bottom safe area, so AppShell also offsets the page content by that inset.
export const NAVBAR_WIDTH = '15rem'
export const HEADER_HEIGHT = '3.5rem'
export const MOBILE_FOOTER_HEIGHT = 'calc(4.5rem + env(safe-area-inset-bottom))'
export const ICON_SIZE = 18
export const ACTIVE_FONT_WEIGHT = 600
export const INACTIVE_FONT_WEIGHT = 400
export const MOBILE_QUERY = '(max-width: 47.99em)'
