import { useState } from 'react'
import { privateSessionConfig } from '../../../shared/config'

export interface NewPassword {
  readonly value: string
  readonly repeated: string
  readonly tooShort: boolean
  readonly mismatch: boolean
  readonly valid: boolean
  readonly setValue: (value: string) => void
  readonly setRepeated: (value: string) => void
  readonly reset: () => void
}

export function useNewPassword(): NewPassword {
  const [value, setValue] = useState('')
  const [repeated, setRepeated] = useState('')
  const tooShort = value !== '' && value.length < privateSessionConfig.minPasswordLength
  const mismatch = repeated !== '' && repeated !== value

  return {
    value,
    repeated,
    tooShort,
    mismatch,
    valid: value.length >= privateSessionConfig.minPasswordLength && repeated === value,
    setValue,
    setRepeated,
    reset: () => {
      setValue('')
      setRepeated('')
    },
  }
}
