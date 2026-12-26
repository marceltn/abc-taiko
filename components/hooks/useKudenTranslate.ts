import { useEffect, useState } from 'react';
import kudenToAbc from './kudenToAbc'

export default function useKudenTranslate (kuden: string) {
  const [abc, setAbc] = useState('')
  
  useEffect(() => {
    setAbc(kudenToAbc(kuden))
  }, [kuden])
  return [kuden, abc]
}
