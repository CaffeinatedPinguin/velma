export const resources = {
  pl: {
    sessions: {
      heading: 'Moje sesje',
      loading: 'Ładowanie sesji…',
      error: 'Nie udało się wczytać sesji.',
      createdAt: 'Utworzono: {{time}}',
      lastUsedAt: 'Ostatnia aktywność: {{time}}',
      ipAddress: 'Adres IP {{ip}}',
      current: 'ta sesja',
      end: 'Zakończ sesję',
      endOthers: 'Wyloguj pozostałe sesje',
      onlyCurrent: 'To jedyna aktywna sesja, więc nie ma innych do zakończenia.',
    },
  },
  en: {
    sessions: {
      heading: 'My sessions',
      loading: 'Loading sessions…',
      error: 'Could not load the sessions.',
      createdAt: 'Created: {{time}}',
      lastUsedAt: 'Last activity: {{time}}',
      ipAddress: 'IP address {{ip}}',
      current: 'this session',
      end: 'End session',
      endOthers: 'Sign out of other sessions',
      onlyCurrent: 'This is the only active session, so there are none to end.',
    },
  },
} as const
