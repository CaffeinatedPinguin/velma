import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { LoginStatus } from './model'
import type { LoginViewProps } from './model'

interface LoginViewState {
  readonly username: string
  readonly password: string
  readonly submitting: boolean
  readonly invalid: boolean
  readonly expired: boolean
  readonly handleUsernameChange: (value: string) => void
  readonly handlePasswordChange: (value: string) => void
  readonly handleSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
}

export function useLoginView({
  onSubmit,
  status = LoginStatus.IDLE,
}: LoginViewProps): LoginViewState {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit({ username, password })
  }

  return {
    username,
    password,
    submitting: status === LoginStatus.SUBMITTING,
    invalid: status === LoginStatus.INVALID_CREDENTIALS,
    expired: status === LoginStatus.SESSION_EXPIRED,
    handleUsernameChange: setUsername,
    handlePasswordChange: setPassword,
    handleSubmit,
  }
}
