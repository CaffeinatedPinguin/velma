import { TASK_TODAY, TODAY } from './tasksApi'

export const AFTER_MIDNIGHT_ID = '66666666-6666-4666-8666-666666666666'
export const BEFORE_MIDNIGHT_ID = '55555555-5555-4555-8555-555555555555'

// Two tasks on opposite sides of midnight in their own zones and in the profile
// zone: only the dueDay of the response says which day the screen shows.
export const AFTER_MIDNIGHT = {
  ...TASK_TODAY,
  id: AFTER_MIDNIGHT_ID,
  title: 'Po północy u zadania',
  zone: 'Pacific/Kiritimati',
  startAt: '2026-12-08T01:00',
  dueDay: TODAY,
  createdAt: '2026-12-01T08:00:00Z',
}

export const BEFORE_MIDNIGHT = {
  ...TASK_TODAY,
  id: BEFORE_MIDNIGHT_ID,
  title: 'Przed północą u zadania',
  zone: 'Pacific/Pago_Pago',
  startAt: '2026-12-07T23:30',
  dueDay: '2026-12-08',
  createdAt: '2026-12-01T08:00:00Z',
}
