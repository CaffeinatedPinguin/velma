import type { InspectorTab } from '../../../shared/ui'

/**
 * The "Dokumenty" tab of the details. The files of a service need an API that
 * arrives with the attachments of payments; until then the tab is not offered
 * and no placeholder content stands in for it. When that API exists, return the
 * real tab here (its panel lists and adds the files) and nothing else changes.
 */
export function documentTabs(): readonly InspectorTab[] {
  return []
}
