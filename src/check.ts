import { DEFAULT_MAX_NOTES, MAX_NOTE_CHARS } from './constants'

export type NoteFile = {
  path: string
  extension: string
  mtime: number
}

export function clampMaxNotes(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < 1) return DEFAULT_MAX_NOTES
  return Math.floor(n)
}

export function isOversize(text: string): boolean {
  return String(text || '').length > MAX_NOTE_CHARS
}

export function selectChangedMarkdownNotes(
  files: NoteFile[],
  lastCheckAt: number,
  maxNotes: number,
): NoteFile[] {
  const cap = clampMaxNotes(maxNotes)
  const since = Number.isFinite(lastCheckAt) ? lastCheckAt : 0
  return files
    .filter((file) => file.extension === 'md' && file.mtime > since)
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, cap)
}
