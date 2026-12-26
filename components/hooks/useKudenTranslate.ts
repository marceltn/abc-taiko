import { useMemo } from 'react'
import { translateKuden } from './kudenToAbc'

export default function useKudenTranslate(kuden: string, title = '', tempo?: number) {
  return useMemo(() => translateKuden(kuden, title, tempo), [kuden, title, tempo])
}
