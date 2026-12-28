import { loadSrc } from '../test/compile.mjs'
import { fetchTransport } from '../test/helpers.mjs'

const { createMcpClient } = await loadSrc('mcp')
const { formatVerdictBlock, stripVerdictBlock } = await loadSrc('format')
const { DEFAULT_ENDPOINT } = await loadSrc('constants')

const notes = [
  {
    path: 'notes/well-sourced.md',
    text: '# Curie notes\n\nMarie Curie won two Nobel Prizes, one in Physics in 1903 and one in Chemistry in 1911.\n',
    expect: 'Found',
  },
  {
    path: 'notes/fake-citation.md',
    text: '# Fake citation\n\nThe hospital window study was published by Ulrich in The Lancet in 1984.\n\nUlrich, R. S. (1984). View through a window may influence recovery from surgery. The Lancet, 2, 420-421.\n',
    expect: 'Contradicted',
  },
  {
    path: 'notes/unsourced.md',
    text: '# Unsourced note\n\nMost people use only 10 percent of their brains.\n',
    expect: 'Contradicted',
  },
]

const client = createMcpClient({
  transport: fetchTransport(fetch),
  endpoint: process.env.SEARCH_FRAGMENTS_URL || DEFAULT_ENDPOINT,
  apiKey: process.env.SEARCH_FRAGMENTS_API_KEY || '',
  runTag: 'obsidian-plugin-e2e',
})

const date = new Date().toISOString().slice(0, 10)
const results = []

for (const note of notes) {
  const points = await client.scanDocument(stripVerdictBlock(note.text))
  const labels = points.map((p) => p.label)
  const block = formatVerdictBlock({ filePath: note.path, date, points })
  const primary = labels.includes(note.expect) ? note.expect : labels[0] || 'Not checked'
  results.push({
    path: note.path,
    expected: note.expect,
    labels,
    primary,
    sources: points.flatMap((p) => p.sources.map((s) => s.url)),
    block,
  })
  console.log(`${note.path}: ${labels.join(', ') || 'none'}`)
  for (const point of points) {
    console.log(`  ${point.label}  ${point.text}`)
    for (const source of point.sources) console.log(`    ${source.url}`)
  }
}

const failed = results.filter((r) => !r.labels.includes(r.expected))
if (failed.length) {
  console.error('E2E verdict mismatch')
  process.exit(1)
}
