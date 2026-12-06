import { writeFileSync } from 'node:fs'

const distPkgUrl = new URL('../dist/package.json', import.meta.url)
writeFileSync(distPkgUrl, `${JSON.stringify({ type: 'module' }, null, 2)}\n`, 'utf8')
