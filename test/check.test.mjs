import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadSrc } from './compile.mjs'

const { clampMaxNotes, isOversize, selectChangedMarkdownNotes } = await loadSrc('check')

test('changed notes are Markdown files newer than lastCheckAt, capped by maxNotes', () => {
  const files = [
    { path: 'old.md', extension: 'md', mtime: 10 },
    { path: 'new-a.md', extension: 'md', mtime: 30 },
    { path: 'new-b.md', extension: 'md', mtime: 40 },
    { path: 'image.png', extension: 'png', mtime: 50 },
    { path: 'new-c.md', extension: 'md', mtime: 20 },
  ]
  const selected = selectChangedMarkdownNotes(files, 15, 2)
  assert.deepEqual(
    selected.map((f) => f.path),
    ['new-b.md', 'new-a.md'],
  )
})

test('maxNotes defaults and oversize detection', () => {
  assert.equal(clampMaxNotes(0), 10)
  assert.equal(clampMaxNotes('7'), 7)
  assert.equal(isOversize('x'.repeat(100_000)), false)
  assert.equal(isOversize('x'.repeat(100_001)), true)
})
