import { contract } from './generated/contract'
import type { OperationId } from './generated/contract'

interface OperationRoute {
  readonly path: string
}

// One placeholder substitution for every operation path from the generated
// contract: the caller names the values, so an id and a slug travel the same
// way. A path cannot be typed by hand here, only through `OperationId`.
export function operationPath(
  operationId: OperationId,
  params: Readonly<Record<string, string>>,
): string {
  const route: OperationRoute = contract[operationId]

  return route.path.replace(/\{(\w+)\}/g, (_placeholder, name: string) => {
    const value = params[name]

    if (value === undefined) {
      throw new Error(`Missing path parameter "${name}"`)
    }

    return encodeURIComponent(value)
  })
}
