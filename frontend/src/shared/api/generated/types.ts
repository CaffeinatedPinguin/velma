// This file is generated, do not edit.
// Source: api/openapi/public.json


import type { components, operations } from './schema'

export type ApiException = components['schemas']['ApiException']
export type ApiFieldError = components['schemas']['ApiFieldError']
export type Language = components['schemas']['Language']
export type LanguageRequest = components['schemas']['LanguageRequest']
export type LanguageResponse = components['schemas']['LanguageResponse']
export type LoginOptionsResponse = components['schemas']['LoginOptionsResponse']
export type LoginRequest = components['schemas']['LoginRequest']
export type MeResponse = components['schemas']['MeResponse']
export type PageResponseTagResponse = components['schemas']['PageResponseTagResponse']
export type SessionResponse = components['schemas']['SessionResponse']
export type TagColor = components['schemas']['TagColor']
export type TagRequest = components['schemas']['TagRequest']
export type TagResponse = components['schemas']['TagResponse']
export type TimeZoneRequest = components['schemas']['TimeZoneRequest']
export type TimeZoneResponse = components['schemas']['TimeZoneResponse']
export type CreateTagResponse = operations['createTag']['responses'][201]['content']['application/json']
export type CreateTagRequest = operations['createTag']['requestBody']['content']['application/json']
export type DeleteTagPath = NonNullable<operations['deleteTag']['parameters']['path']>
export type DownloadFileResponse = operations['downloadFile']['responses'][200]['content']['application/octet-stream']
export type DownloadFilePath = NonNullable<operations['downloadFile']['parameters']['path']>
export type GetLanguageResponse = operations['getLanguage']['responses'][200]['content']['application/json']
export type GetLoginOptionsResponse = operations['getLoginOptions']['responses'][200]['content']['application/json']
export type GetMeResponse = operations['getMe']['responses'][200]['content']['application/json']
export type GetTagResponse = operations['getTag']['responses'][200]['content']['application/json']
export type GetTagPath = NonNullable<operations['getTag']['parameters']['path']>
export type GetTagsResponse = operations['getTags']['responses'][200]['content']['application/json']
export type GetTagsQuery = NonNullable<operations['getTags']['parameters']['query']>
export type GetTimeZoneResponse = operations['getTimeZone']['responses'][200]['content']['application/json']
export type ListMySessionsResponse = operations['listMySessions']['responses'][200]['content']['application/json']
export type LogInLocallyRequest = operations['logInLocally']['requestBody']['content']['application/json']
export type RevokeMySessionPath = NonNullable<operations['revokeMySession']['parameters']['path']>
export type SetLanguageResponse = operations['setLanguage']['responses'][200]['content']['application/json']
export type SetLanguageRequest = operations['setLanguage']['requestBody']['content']['application/json']
export type SetTimeZoneResponse = operations['setTimeZone']['responses'][200]['content']['application/json']
export type SetTimeZoneRequest = operations['setTimeZone']['requestBody']['content']['application/json']
export type UpdateTagResponse = operations['updateTag']['responses'][200]['content']['application/json']
export type UpdateTagRequest = operations['updateTag']['requestBody']['content']['application/json']
export type UpdateTagPath = NonNullable<operations['updateTag']['parameters']['path']>
