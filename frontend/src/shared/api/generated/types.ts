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
export type PageResponseTaskListResponse = components['schemas']['PageResponseTaskListResponse']
export type SessionResponse = components['schemas']['SessionResponse']
export type TagColor = components['schemas']['TagColor']
export type TagRequest = components['schemas']['TagRequest']
export type TagResponse = components['schemas']['TagResponse']
export type TaskListArchiveRequest = components['schemas']['TaskListArchiveRequest']
export type TaskListPositionRequest = components['schemas']['TaskListPositionRequest']
export type TaskListRequest = components['schemas']['TaskListRequest']
export type TaskListResponse = components['schemas']['TaskListResponse']
export type TimeZoneRequest = components['schemas']['TimeZoneRequest']
export type TimeZoneResponse = components['schemas']['TimeZoneResponse']
export type ArchiveTaskListResponse = operations['archiveTaskList']['responses'][200]['content']['application/json']
export type ArchiveTaskListRequest = operations['archiveTaskList']['requestBody']['content']['application/json']
export type ArchiveTaskListPath = NonNullable<operations['archiveTaskList']['parameters']['path']>
export type CreateTagResponse = operations['createTag']['responses'][201]['content']['application/json']
export type CreateTagRequest = operations['createTag']['requestBody']['content']['application/json']
export type CreateTaskListResponse = operations['createTaskList']['responses'][201]['content']['application/json']
export type CreateTaskListRequest = operations['createTaskList']['requestBody']['content']['application/json']
export type DeleteTagPath = NonNullable<operations['deleteTag']['parameters']['path']>
export type DeleteTaskListPath = NonNullable<operations['deleteTaskList']['parameters']['path']>
export type DownloadFileResponse = operations['downloadFile']['responses'][200]['content']['application/octet-stream']
export type DownloadFilePath = NonNullable<operations['downloadFile']['parameters']['path']>
export type GetLanguageResponse = operations['getLanguage']['responses'][200]['content']['application/json']
export type GetLoginOptionsResponse = operations['getLoginOptions']['responses'][200]['content']['application/json']
export type GetMeResponse = operations['getMe']['responses'][200]['content']['application/json']
export type GetTagResponse = operations['getTag']['responses'][200]['content']['application/json']
export type GetTagPath = NonNullable<operations['getTag']['parameters']['path']>
export type GetTagsResponse = operations['getTags']['responses'][200]['content']['application/json']
export type GetTagsQuery = NonNullable<operations['getTags']['parameters']['query']>
export type GetTaskListResponse = operations['getTaskList']['responses'][200]['content']['application/json']
export type GetTaskListPath = NonNullable<operations['getTaskList']['parameters']['path']>
export type GetTaskListsResponse = operations['getTaskLists']['responses'][200]['content']['application/json']
export type GetTaskListsQuery = NonNullable<operations['getTaskLists']['parameters']['query']>
export type GetTimeZoneResponse = operations['getTimeZone']['responses'][200]['content']['application/json']
export type ListMySessionsResponse = operations['listMySessions']['responses'][200]['content']['application/json']
export type LogInLocallyRequest = operations['logInLocally']['requestBody']['content']['application/json']
export type MoveTaskListResponse = operations['moveTaskList']['responses'][200]['content']['application/json']
export type MoveTaskListRequest = operations['moveTaskList']['requestBody']['content']['application/json']
export type MoveTaskListPath = NonNullable<operations['moveTaskList']['parameters']['path']>
export type RevokeMySessionPath = NonNullable<operations['revokeMySession']['parameters']['path']>
export type SetLanguageResponse = operations['setLanguage']['responses'][200]['content']['application/json']
export type SetLanguageRequest = operations['setLanguage']['requestBody']['content']['application/json']
export type SetTimeZoneResponse = operations['setTimeZone']['responses'][200]['content']['application/json']
export type SetTimeZoneRequest = operations['setTimeZone']['requestBody']['content']['application/json']
export type UpdateTagResponse = operations['updateTag']['responses'][200]['content']['application/json']
export type UpdateTagRequest = operations['updateTag']['requestBody']['content']['application/json']
export type UpdateTagPath = NonNullable<operations['updateTag']['parameters']['path']>
export type UpdateTaskListResponse = operations['updateTaskList']['responses'][200]['content']['application/json']
export type UpdateTaskListRequest = operations['updateTaskList']['requestBody']['content']['application/json']
export type UpdateTaskListPath = NonNullable<operations['updateTaskList']['parameters']['path']>
