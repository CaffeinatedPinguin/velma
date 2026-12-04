import type { PageResponseTagResponse, TagResponse } from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'

export const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
export const TAGS_PATH = ['', 'api', 'v1', 'tags'].join('/')

export const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

export const TAG_HOME = {
  id: 'tag-home',
  name: 'Dom',
  color: 'BLUE',
  usageCount: 4,
} satisfies TagResponse

export const TAG_FINANCE = {
  id: 'tag-finance',
  name: 'Finanse',
  color: 'GREEN',
  usageCount: 7,
} satisfies TagResponse

export const TAG_WORK = {
  id: 'tag-work',
  name: 'Praca',
  color: 'ORANGE',
  usageCount: 12,
} satisfies TagResponse

export const TAG_HEALTH = {
  id: 'tag-health',
  name: 'Zdrowie',
  color: null,
  usageCount: 2,
} satisfies TagResponse

export const TAGS: readonly TagResponse[] = [TAG_HOME, TAG_FINANCE, TAG_WORK, TAG_HEALTH]

export function tagPage(
  items: readonly TagResponse[],
  page = 0,
  totalPages = 1,
): PageResponseTagResponse {
  return {
    items: [...items],
    page,
    size: 100,
    totalElements: items.length,
    totalPages,
  }
}

export function tagPath(id: string): string {
  return `${TAGS_PATH}/${id}`
}

export function hasRequest(requests: readonly ApiRequest[], method: string, url: string): boolean {
  return requests.some((request) => request.method === method && request.url === url)
}

export function tagResponder(
  items: readonly TagResponse[] = TAGS,
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    const override = overrides[key]
    if (override !== undefined) {
      return override
    }
    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
    }
    if (key === apiKey('GET', TAGS_PATH)) {
      return { status: 200, data: tagPage(items) }
    }
    return { status: 204 }
  }
}

/** Answers the catalog through `respond`; every other tag-screen request stays the default. */
export function tagsCatalogResponder(
  respond: (request: ApiRequest) => ApiReply | Promise<ApiReply>,
): ApiResponder {
  const rest = tagResponder()
  return (request) =>
    request.method === 'GET' && request.url === TAGS_PATH ? respond(request) : rest(request)
}
