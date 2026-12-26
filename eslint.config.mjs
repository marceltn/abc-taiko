import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'

export default defineConfig([
  ...nextVitals,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts']),
  {
    rules: {
      // New in eslint-plugin-react-hooks 7. The storage and kuden hooks set
      // state in effects; keep it visible as a warning until they are reworked.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
])
