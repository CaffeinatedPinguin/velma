import { dashboardTexts } from './i18n/dashboard'
import { errorTexts } from './i18n/errors'
import { methodsTexts } from './i18n/methods'
import { navTexts } from './i18n/nav'
import { occurrencesTexts } from './i18n/occurrences'
import { servicesTexts } from './i18n/services'
import { settingsTexts } from './i18n/settings'
import { settleTexts } from './i18n/settle'
import { sharedTexts } from './i18n/shared'
import { statisticsTexts } from './i18n/statistics'

// One text file per screen area (i18n/<area>.ts, Polish and English side by
// side), merged here, so parallel work on two areas never touches the same file.
export const resources = {
  pl: {
    payments: {
      error: errorTexts.pl,
      nav: navTexts.pl,
      shared: sharedTexts.pl,
      dashboard: dashboardTexts.pl,
      services: servicesTexts.pl,
      methods: methodsTexts.pl,
      occurrences: occurrencesTexts.pl,
      settle: settleTexts.pl,
      statistics: statisticsTexts.pl,
      settings: settingsTexts.pl,
    },
  },
  en: {
    payments: {
      error: errorTexts.en,
      nav: navTexts.en,
      shared: sharedTexts.en,
      dashboard: dashboardTexts.en,
      services: servicesTexts.en,
      methods: methodsTexts.en,
      occurrences: occurrencesTexts.en,
      settle: settleTexts.en,
      statistics: statisticsTexts.en,
      settings: settingsTexts.en,
    },
  },
} as const
