export const PushoverStatus = {
  LOADING: 'loading',
  ERROR: 'error',
  READY: 'ready',
} as const

export type PushoverStatus = (typeof PushoverStatus)[keyof typeof PushoverStatus]

export interface PushoverNotice {
  readonly text: string
  readonly error: boolean
}

export interface PushoverFormModel {
  readonly applicationToken: string
  readonly userKey: string
  readonly saving: boolean
  readonly saveDisabled: boolean
  readonly setApplicationToken: (value: string) => void
  readonly setUserKey: (value: string) => void
  readonly save: () => void
}

export interface PushoverActionsModel {
  readonly testing: boolean
  readonly deleting: boolean
  readonly confirming: boolean
  readonly sendTest: () => void
  readonly askRemove: () => void
  readonly cancelRemove: () => void
  readonly remove: () => void
}

export interface PushoverModel extends PushoverFormModel, PushoverActionsModel {
  readonly status: PushoverStatus
  readonly available: boolean
  readonly configured: boolean
  readonly notice: PushoverNotice | null
  readonly retry: () => void
}
