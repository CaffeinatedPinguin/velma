export const resources = {
  pl: {
    auth: {
      login: {
        heading: 'Zaloguj się',
        subtitle: 'Wybierz sposób logowania.',
        username: 'Login',
        usernamePlaceholder: 'np. jan.kowalski',
        password: 'Hasło',
        passwordPlaceholder: 'Hasło',
        submit: 'Zaloguj',
        submitting: 'Logowanie…',
        divider: 'lub',
        sso: 'Zaloguj przez SSO',
        ssoRetry: 'Spróbuj ponownie przez SSO',
        redirectNotice: 'Zostaniesz przekierowany do dostawcy SSO.',
        unavailable: 'Logowanie jest chwilowo niedostępne.',
        invalidCredentials: 'Nieprawidłowy login lub hasło.',
        loginError: 'Nie udało się zalogować. Spróbuj ponownie.',
        providerError:
          'Nie udało się połączyć z dostawcą logowania. Spróbuj ponownie albo zaloguj się kontem lokalnym.',
        sessionExpired: {
          heading: 'Sesja wygasła',
          message: 'Zaloguj się ponownie. Wrócisz do miejsca, w którym byłeś: {{target}}.',
          messageFallback: 'Zaloguj się ponownie, aby kontynuować.',
        },
      },
      loggedOut: {
        heading: 'Wylogowano',
        thisDevice: 'Sesja na tym urządzeniu została zakończona.',
        otherDevice:
          'Ta sesja została zakończona z innego urządzenia. Zaloguj się ponownie, aby kontynuować.',
        submit: 'Zaloguj ponownie',
      },
      home: {
        heading: 'Witaj, {{name}}',
        sessions: 'Moje sesje',
        logout: 'Wyloguj',
      },
    },
  },
  en: {
    auth: {
      login: {
        heading: 'Sign in',
        subtitle: 'Choose how to sign in.',
        username: 'Username',
        usernamePlaceholder: 'e.g. jane.doe',
        password: 'Password',
        passwordPlaceholder: 'Password',
        submit: 'Sign in',
        submitting: 'Signing in…',
        divider: 'or',
        sso: 'Sign in with SSO',
        ssoRetry: 'Try SSO again',
        redirectNotice: 'You will be redirected to the SSO provider.',
        unavailable: 'Sign-in is currently unavailable.',
        invalidCredentials: 'Incorrect username or password.',
        loginError: 'Could not sign in. Try again.',
        providerError:
          'Could not connect to the sign-in provider. Try again or sign in with a local account.',
        sessionExpired: {
          heading: 'Session expired',
          message: 'Sign in again. You will return to where you were: {{target}}.',
          messageFallback: 'Sign in again to continue.',
        },
      },
      loggedOut: {
        heading: 'Signed out',
        thisDevice: 'The session on this device has ended.',
        otherDevice: 'This session was ended from another device. Sign in again to continue.',
        submit: 'Sign in again',
      },
      home: {
        heading: 'Welcome, {{name}}',
        sessions: 'My sessions',
        logout: 'Sign out',
      },
    },
  },
} as const
