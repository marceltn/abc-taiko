import { Dispatch, SetStateAction, useEffect, useState } from "react"

export const storageKey = (attribute: string) => `@abc-taiko/${attribute}`

const useStorage = (attribute: string): [string, Dispatch<SetStateAction<string>>] => {
  const [storageValue, setStorageValue] = useState<string>('')
  const key = storageKey(attribute)

  useEffect(() => {
    setStorageValue(window.localStorage.getItem(key) || '')
  }, [])

  useEffect(() => {
    if (window) window.localStorage.setItem(key, storageValue)
  
  }, [key, storageValue])

  return [storageValue, setStorageValue]
}

export default useStorage
