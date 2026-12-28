import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const BANNED = [
  'backed up',
  '100% correct',
  'never',
  'always',
  'guaranteed',
  'spell check',
  'citation checker',
  'claim checker',
  'built to decline rather than guess',
  'Successful arrival',
  'Confident drop-off',
]

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist-test'])
const SKIP_FILES = new Set(['test/copy.test.mjs', '.github/workflows/test.yml'])

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    const rel = full.replace(/^\.\//, '')
    if (statSync(full).isDirectory()) walk(full, files)
    else if (!SKIP_FILES.has(rel) && !SKIP_FILES.has(full)) files.push(full)
  }
  return files
}

test('repo files contain no banned words and no HCA', () => {
  const files = walk('.')
  for (const file of files) {
    if (file.endsWith('package-lock.json') || file.endsWith('main.js')) continue
    const text = readFileSync(file, 'utf8')
    const lower = text.toLowerCase()
    for (const word of BANNED) {
      assert.equal(lower.includes(word.toLowerCase()), false, `${file} contains banned wording: ${word}`)
    }
    assert.equal(/\bHCA\b/.test(text), false, `${file} mentions HCA`)
  }
})

test('manifest, README, and settings copy stay within the required wording', () => {
  const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'))
  const versions = JSON.parse(readFileSync('versions.json', 'utf8'))
  const readme = readFileSync('README.md', 'utf8')
  const settings = readFileSync('src/settings.ts', 'utf8')
  const main = readFileSync('src/main.ts', 'utf8')

  assert.equal(manifest.id, 'search-fragments')
  assert.equal(manifest.name, 'Search Fragments')
  assert.equal(manifest.version, '1.0.1')
  assert.equal(manifest.minAppVersion, '1.4.0')
  assert.equal(manifest.author, 'Search Fragments')
  assert.equal(manifest.authorUrl, 'https://searchfragments.com')
  assert.equal(manifest.isDesktopOnly, false)
  assert.ok(manifest.description.length < 125, `description is ${manifest.description.length} chars`)
  assert.deepEqual(versions, { '1.0.0': '1.4.0', '1.0.1': '1.4.0' })

  assert.match(readme, /Note text is sent to `searchfragments.com` for checking; document text is not stored in the logs\. This plugin includes no tracking or analytics\./)
  assert.match(readme, /hello@searchfragments.com/)
  assert.match(readme, /Check this note/)
  assert.match(readme, /Check changed notes/)
  assert.match(readme, /vault\.getMarkdownFiles/)
  assert.match(readme, /Only changed notes are sent/)
  assert.equal(readme.includes('Until the community listing is published'), false)
  assert.match(settings, /Note text is sent to `searchfragments.com` for checking; document text is not stored in the logs\./)
  assert.match(settings, /getSettingDefinitions/)
  assert.match(main, /Check this note/)
  assert.match(main, /Check changed notes/)
  assert.match(main, /requestUrl/)
  assert.equal(main.includes('innerHTML'), false)
})
