// Whether this tab holds the key of the private session. The API client then asks
// the server for the encrypted lists too; the key itself never travels.
let granted = false

export function setPrivateAccess(value: boolean): void {
  granted = value
}

export function hasPrivateAccess(): boolean {
  return granted
}
