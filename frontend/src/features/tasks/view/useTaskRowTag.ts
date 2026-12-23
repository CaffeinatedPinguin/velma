import { useTaskTagOptions } from '../api/tasks.queries'

/**
 * The first tag name of a row, or null. The tags belong to their own feature, so
 * the tasks read their names from the public API contract; the mockup shows at
 * most one tag per row.
 */
export function useTaskRowTag(tagIds: readonly string[]): string | null {
  const tags = useTaskTagOptions()
  const first = tagIds
    .map((id) => tags.data?.find((candidate) => candidate.id === id))
    .find((tag) => tag !== undefined)

  return first?.name ?? null
}
