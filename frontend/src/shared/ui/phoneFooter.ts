import { createContext, useContext, useEffect } from 'react'
import type { Dispatch, SetStateAction } from 'react'

export interface PhoneFooterControl {
  readonly hidden: boolean
  readonly setHidden: Dispatch<SetStateAction<boolean>>
}

export const PhoneFooterContext = createContext<PhoneFooterControl | null>(null)

export function usePhoneFooterHidden(): boolean {
  return useContext(PhoneFooterContext)?.hidden ?? false
}

/** A fullscreen phone editor hides the bottom navigation while it is mounted. */
export function useHidePhoneFooter(active: boolean): void {
  const setHidden = useContext(PhoneFooterContext)?.setHidden
  useEffect(() => {
    if (setHidden === undefined) {
      return undefined
    }
    setHidden(active)
    return () => {
      setHidden(false)
    }
  }, [setHidden, active])
}
