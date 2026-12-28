import {
  BLOCK_END,
  BLOCK_START,
  NOT_REACHABLE_NOTE,
  VERDICT_TAG,
} from './constants'
import { tally, type MappedPoint } from './verdict'

export function stripVerdictBlock(original: string): string {
  const text = String(original || '')
  const start = text.indexOf(BLOCK_START)
  const end = text.indexOf(BLOCK_END)
  if (start >= 0 && end > start) {
    const before = text.slice(0, start).replace(/\s*$/, '')
    const after = text.slice(end + BLOCK_END.length).replace(/^\s*/, '')
    if (!before) return after
    if (!after) return before + (before.endsWith('\n') ? '' : '\n')
    return `${before}\n\n${after}`
  }
  return text
}

export function formatVerdictBlock({
  filePath,
  date,
  points,
}: {
  filePath: string
  date: string
  points: MappedPoint[]
}): string {
  const counts = tally(points)
  const lines = [
    '## Checked by Search Fragments',
    '',
    `\`${filePath}\` · ${date}`,
    '',
    `Found ${counts.Found} · Leads ${counts.Leads} · Contradicted ${counts.Contradicted} · Not reachable ${counts['Not reachable']}`,
    '',
  ]
  for (const p of points) {
    const tag = VERDICT_TAG[p.label] || 'not-checked'
    lines.push(`- **${p.label}** #search-fragments #${tag}`)
    lines.push(`  ${oneLine(p.text)}`)
    if (p.note) lines.push(`  ${oneLine(p.note)}`)
    for (const s of p.sources) {
      const title = oneLine(s.title) || s.host || s.url
      const target = String(s.url).replace(/</g, '%3C').replace(/>/g, '%3E').replace(/\s/g, '%20')
      lines.push(`  - [${escapeLink(title)}](<${target}>) (${s.host})`)
      if (s.quote) lines.push(`    > ${oneLine(s.quote)}`)
    }
  }
  if (points.some((p) => p.label === 'Not reachable')) {
    lines.push('', NOT_REACHABLE_NOTE)
  }
  lines.push('', 'Checked with [Search Fragments](https://searchfragments.com).')
  return lines.join('\n')
}

export function upsertVerdictBlock(original: string, block: string): string {
  const wrapped = `${BLOCK_START}\n${block}\n${BLOCK_END}`
  const text = String(original || '')
  const start = text.indexOf(BLOCK_START)
  const end = text.indexOf(BLOCK_END)
  if (start >= 0 && end > start) {
    return text.slice(0, start) + wrapped + text.slice(end + BLOCK_END.length)
  }
  const trimmed = text.replace(/\s*$/, '')
  return `${trimmed}\n\n${wrapped}\n`
}

function oneLine(t: string): string {
  return String(t || '').replace(/\s+/g, ' ').trim()
}

function escapeLink(t: string): string {
  return String(t).replace(/([\[\]])/g, '\\$1')
}
