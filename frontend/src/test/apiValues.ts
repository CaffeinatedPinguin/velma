/** True when an optional query or response value is present. */
export function isSet(value: string | null | undefined): value is string {
  return value !== undefined && value !== null
}
