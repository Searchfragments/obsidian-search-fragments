import * as esbuild from 'esbuild'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
let built = false

export async function loadSrc(name) {
  if (!built) {
    mkdirSync(resolve(root, 'dist-test'), { recursive: true })
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: [
        'src/mcp.ts',
        'src/format.ts',
        'src/verdict.ts',
        'src/constants.ts',
        'src/check.ts',
        'src/http.ts',
      ],
      outdir: 'dist-test',
      bundle: true,
      format: 'esm',
      platform: 'neutral',
      target: 'es2022',
    })
    built = true
  }
  return import(pathToFileURL(resolve(root, 'dist-test', `${name}.js`)).href)
}
