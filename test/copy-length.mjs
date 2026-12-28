import { readFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'))
if (manifest.description.length >= 125) {
  console.error(`manifest description is ${manifest.description.length} characters`)
  process.exit(1)
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
if (pkg.description.length >= 125) {
  console.error(`package description is ${pkg.description.length} characters`)
  process.exit(1)
}
