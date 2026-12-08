// Shell texts that the shared bundle does not own: the global "Add" control,
// its phone quick-add sheet and the one place that opens a new task.
export const resources = {
  pl: {
    shell: {
      add: 'Dodaj',
      quickAdd: 'Szybkie dodawanie',
      section: { tasks: 'Zadania', global: 'Globalne' },
      state: {
        errorTitle: 'Nie udało się wczytać strony',
        errorText: 'Sprawdź połączenie i spróbuj ponownie.',
        notFoundTitle: 'Nie znaleziono',
        notFoundText: 'Taka strona lub lista nie istnieje.',
        backToToday: 'Przejdź do Dziś',
      },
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
      section: { tasks: 'Tasks', global: 'General' },
      state: {
        errorTitle: 'Could not load the page',
        errorText: 'Check the connection and try again.',
        notFoundTitle: 'Not found',
        notFoundText: 'This page or list does not exist.',
        backToToday: 'Go to Today',
      },
      addMenu: {
        task: 'Task',
        taskHint: 'Title, due date, list, tags',
      },
    },
  },
} as const
