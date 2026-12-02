export const resources = {
  pl: {
    profile: {
      heading: 'Profil',
      loading: 'Ładowanie profilu…',
      loadError: 'Nie udało się wczytać profilu.',
      saveError: 'Nie udało się zapisać zmian. Spróbuj ponownie.',
      timeZone: {
        heading: 'Strefa czasowa',
        label: 'Strefa czasowa',
        results: 'Wyniki',
        default: 'Domyślnie: {{zone}}',
        reset: 'Przywróć domyślne',
        cancel: 'Anuluj',
        save: 'Zapisz zmiany',
        unknown: 'Nieznana strefa czasowa. Wybierz z listy.',
      },
      language: {
        heading: 'Język',
        label: 'Język',
        polish: 'Polski',
        english: 'English',
        default: 'Domyślnie: język przeglądarki ({{language}})',
        reset: 'Przywróć domyślne',
      },
    },
  },
  en: {
    profile: {
      heading: 'Profile',
      loading: 'Loading the profile…',
      loadError: 'Could not load the profile.',
      saveError: 'Could not save the changes. Try again.',
      timeZone: {
        heading: 'Time zone',
        label: 'Time zone',
        results: 'Results',
        default: 'Default: {{zone}}',
        reset: 'Restore default',
        cancel: 'Cancel',
        save: 'Save changes',
        unknown: 'Unknown time zone. Choose one from the list.',
      },
      language: {
        heading: 'Language',
        label: 'Language',
        polish: 'Polski',
        english: 'English',
        default: 'Default: browser language ({{language}})',
        reset: 'Restore default',
      },
    },
  },
} as const
