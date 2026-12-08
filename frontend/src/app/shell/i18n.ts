// Shell texts that the shared bundle does not own: the global "Add" control,
// its phone quick-add sheet and the one place that opens a new task.
export const resources = {
  pl: {
    shell: {
      add: 'Dodaj',
      quickAdd: 'Szybkie dodawanie',
      addMenu: {
        task: 'Zadanie',
        taskHint: 'Tytuł, termin, lista, tagi',
      },
    },
  },
  en: {
    shell: {
      add: 'Add',
      quickAdd: 'Quick add',
      addMenu: {
        task: 'Task',
        taskHint: 'Title, due date, list, tags',
      },
    },
  },
} as const
