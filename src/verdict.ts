import { asString, isRecord } from './parse'

const LABEL: Record<string, string> = {
  supported: 'Found',
  ORIGIN_OF_TRUTH: 'Found',
  REGISTRY_RECORD: 'Found',
  partially_supported: 'Leads',
  PARTIAL_ORIGIN: 'Leads',
  insufficient_evidence: 'Leads',
  unsupported: 'Contradicted',
  NOT_REACHABLE: 'Not reachable',
}

export type ScanEvidence = {
  title?: string
  url?: string
  quote?: string
}

export type ScanElement = {
  status?: string
  verdict?: string | null
  served_label?: string | null
  text?: string
  kind?: string
  stated_limits?: string
  message?: string
  basis?: string
  evidence?: ScanEvidence[]
}

function asScanEvidence(value: unknown): ScanEvidence | null {
  if (!isRecord(value)) return null
  return {
    title: asString(value.title),
    url: asString(value.url),
    quote: asString(value.quote),
  }
}

export function asScanElement(value: unknown): ScanElement | null {
  if (!isRecord(value)) return null
  const evidence = Array.isArray(value.evidence)
    ? value.evidence.map(asScanEvidence).filter((item): item is ScanEvidence => item !== null)
    : undefined
  const verdict =
    value.verdict === null ? null : asString(value.verdict) === undefined ? undefined : asString(value.verdict)
  const servedLabel =
    value.served_label === null
      ? null
      : asString(value.served_label) === undefined
        ? undefined
        : asString(value.served_label)
  return {
    status: asString(value.status),
    verdict,
    served_label: servedLabel,
    text: asString(value.text),
    kind: asString(value.kind),
    stated_limits: asString(value.stated_limits),
    message: asString(value.message),
    basis: asString(value.basis),
    evidence,
  }
}

export type MappedSource = {
  title: string
  url: string
  quote: string
  host: string
}

export type MappedPoint = {
  text: string
  kind: string
  label: string
  verdict: string | null
  status: string
  note: string
  sources: MappedSource[]
}

/**
 * Map a scan_document element to Found / Leads / Contradicted / Not reachable / Not checked.
 * served_label is ignored: it is null on verify_claim.
 */
export function verdictLabelFor(element: ScanElement | null | undefined): string {
  if (!element || element.status !== 'checked') return 'Not checked'
  return LABEL[element.verdict ?? ''] ?? 'Not reachable'
}

export function isHttpUrl(url: string | undefined): boolean {
  const raw = String(url || '').trim()
  if (!/^https?:\/\//i.test(raw)) return false
  try {
    const parsed = new URL(raw)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url || ''
  }
}

function clip(t: string | undefined, n = 80): string {
  if (!t) return ''
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t
}

export function webSources(evidence: ScanElement['evidence']): MappedSource[] {
  return (evidence ?? [])
    .filter((s) => s && isHttpUrl(s.url))
    .slice(0, 3)
    .map((s) => ({
      title: clip(s.title) || hostOf(String(s.url)),
      url: String(s.url).trim(),
      quote: s.quote || '',
      host: hostOf(String(s.url)),
    }))
}

export function mapElement(element: ScanElement): MappedPoint {
  const label = verdictLabelFor(element)
  return {
    text: element?.text || '',
    kind: element?.kind || 'claim',
    label,
    verdict: element?.verdict ?? null,
    status: element?.status ?? '',
    note: element?.stated_limits || element?.message || element?.basis || '',
    sources: webSources(element?.evidence),
  }
}

export function tally(points: Array<{ label: string }>): Record<string, number> {
  const counts: Record<string, number> = {
    Found: 0,
    Leads: 0,
    Contradicted: 0,
    'Not reachable': 0,
    'Not checked': 0,
  }
  for (const p of points) counts[p.label] = (counts[p.label] ?? 0) + 1
  return counts
}
