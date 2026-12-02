// This file is generated, do not edit.
// Source: api/openapi/public.json


import type { components, operations } from './schema'

export type ApiException = components['schemas']['ApiException']
export type ApiFieldError = components['schemas']['ApiFieldError']
export type MeResponse = components['schemas']['MeResponse']
export type SessionResponse = components['schemas']['SessionResponse']
export type GetMeResponse = operations['getMe']['responses'][200]['content']['application/json']
export type ListMySessionsResponse = operations['listMySessions']['responses'][200]['content']['application/json']
export type RevokeMySessionPath = NonNullable<operations['revokeMySession']['parameters']['path']>
