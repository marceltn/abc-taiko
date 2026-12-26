import { useEffect, useState } from 'react';
import kudenToAbc from './kudenToAbc'

export default function useKudenTranslate (kuden: string, title = '') {
  const [abc, setAbc] = useState('')
  
  useEffect(() => {
    setAbc(kudenToAbc(kuden, title))
  }, [kuden, title])
  return [kuden, abc]
}
