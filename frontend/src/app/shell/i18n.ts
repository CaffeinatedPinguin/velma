// Shell texts that the shared bundle does not own: the global "Add" control,
// its phone quick-add sheet and the module entries.
export const resources = {
  pl: {
    shell: {
      add: 'Dodaj',
      quickAdd: 'Szybkie dodawanie',
      section: { modules: 'Moduły', tasks: 'Zadania', notes: 'Notatki', global: 'Globalne' },
      modules: { tasks: 'Zadania', notes: 'Notatki' },
      switchModule: '{{module}} — zmień moduł',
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
        note: 'Nowa notatka',
        noteHint: 'Tytuł, treść, tagi',
        append: 'Doklej do notatki',
        appendHint: 'Dopisz tekst na końcu notatki',
      },
    },
  },
  en: {
    shell: {
      add: 'Add',
      quickAdd: 'Quick add',
      section: { modules: 'Modules', tasks: 'Tasks', notes: 'Notes', global: 'General' },
      modules: { tasks: 'Tasks', notes: 'Notes' },
      switchModule: '{{module}} — switch module',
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
        note: 'New note',
        noteHint: 'Title, content, tags',
        append: 'Append to note',
        appendHint: 'Add text at the end of a note',
      },
    },
  },
} as const
