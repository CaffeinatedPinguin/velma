import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'

// The time zone plugin depends on the utc plugin, and both are registered once
// here so every date helper in shared/date uses the same configured instance.
dayjs.extend(utc)
dayjs.extend(timezone)

export { dayjs }
