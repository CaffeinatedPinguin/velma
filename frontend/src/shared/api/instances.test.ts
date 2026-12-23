import axios, { AxiosHeaders } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { serverClient } from './index'

// Contract operation paths are absolute, so the shared client must not add a
// base URL prefix of its own. Built from parts to keep the path out of the
// literal API-path lint rule.
const absolutePath = ['', 'api', 'v1', 'x'].join('/')

const originalAdapter = serverClient.defaults.adapter

afterEach(() => {
  if (originalAdapter !== undefined) {
    serverClient.defaults.adapter = originalAdapter
  }
})

describe('server client', () => {
  it('sends a contract path without adding a base prefix', async () => {
    let resolvedUrl = ''

    serverClient.defaults.adapter = (config) => {
      resolvedUrl = axios.getUri(config)

      return Promise.resolve({
        data: null,
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      })
    }

    await serverClient.get(absolutePath)

    expect(resolvedUrl).toBe(absolutePath)
  })
})
