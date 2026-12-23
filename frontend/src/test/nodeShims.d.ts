// Minimal declarations for the Node built-ins the convention tests use. The
// frontend has no @types/node dependency; only these two shapes are needed.
declare const process: {
  cwd(): string
}

declare module 'node:fs' {
  interface Dirent {
    readonly name: string
    isDirectory(): boolean
  }

  function readdirSync(path: string, options: { withFileTypes: true }): Dirent[]
  function readFileSync(path: string, encoding: 'utf8'): string
}

declare module 'node:crypto' {
  const webcrypto: Crypto
}
