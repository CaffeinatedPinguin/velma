export const resources = {
  pl: {
    tasks: {
      error: {
        task_list_not_found: 'Nie znaleziono listy zadań.',
        task_list_name_invalid: 'Nazwa listy zadań jest nieprawidłowa.',
        task_list_position_invalid: 'Docelowa pozycja listy jest nieprawidłowa.',
        invalid_schedule: 'Harmonogram zadania jest nieprawidłowy.',
        invalid_schedule_range: 'Koniec harmonogramu zadania musi być po jego początku.',
      },
    },
  },
  en: {
    tasks: {
      error: {
        task_list_not_found: 'The task list was not found.',
        task_list_name_invalid: 'The task list name is invalid.',
        task_list_position_invalid: 'The target list position is invalid.',
        invalid_schedule: 'The task schedule is invalid.',
        invalid_schedule_range: 'The end of the task schedule must be after its start.',
      },
    },
  },
} as const
