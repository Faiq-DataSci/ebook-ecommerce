import { mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const outDir = fileURLToPath(new URL('../dist-vercel', import.meta.url))
const entryFile = fileURLToPath(new URL('../src/app.ts', import.meta.url))

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

await build({
  entryPoints: [entryFile],
  outfile: `${outDir}/app.cjs`,
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  packages: 'external',
  sourcemap: false,
  logLevel: 'info',
  banner: {
    js: 'const __importMetaUrl = require("node:url").pathToFileURL(__filename).href;',
  },
  define: {
    'import.meta.url': '__importMetaUrl',
  },
  footer: {
    js: 'if (module.exports && typeof module.exports.default === "function") { const __app = module.exports.default; __app.default = __app; module.exports = __app; }',
  },
})
