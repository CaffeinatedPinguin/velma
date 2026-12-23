import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

declare const process: { cwd(): string }

const defaultApiBasePath = '/api'

function apiProxyPrefix(url: string): string {
  const segment = url.split('/').find((part) => part !== '') ?? 'api'

  return `/${segment}`
}

export default defineConfig(({ mode }) => {
  const env: Record<string, string | undefined> = loadEnv(mode, process.cwd(), '')
  const backend = env.DEV_BACKEND_URL ?? 'http://localhost:8080'
  const apiBasePath = env.VITE_API_BASE_PATH ?? defaultApiBasePath

  return {
    plugins: [react()],
    build: {
      // Fonts stay separate files: a data: URI would need font-src data: in the CSP (ADR 0005).
      assetsInlineLimit: 0,
    },
    server: {
      proxy: {
        [apiProxyPrefix(apiBasePath)]: backend,
        '/oauth2': backend,
        '/login/oauth2': backend,
        '/logout': backend,
      },
    },
    test: {
      // Leave CPU time for the concurrent Maven build and browser-like DOM timers.
      maxWorkers: 4,
      // One VM context per file keeps the isolation of a fresh worker, without starting one per file.
      pool: 'vmThreads',
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      env: {
        VITE_API_BASE_PATH: defaultApiBasePath,
      },
    },
  }
})
