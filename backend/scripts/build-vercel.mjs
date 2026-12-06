import { mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const outDir = fileURLToPath(new URL('../dist-vercel', import.meta.url))
const entryFile = fileURLToPath(new URL('../src/app.ts', import.meta.url))

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

await build({
  entryPoints: [entryFile],
  outfile: `${outDir}/app.mjs`,
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  packages: 'external',
  sourcemap: false,
  logLevel: 'info',
})
