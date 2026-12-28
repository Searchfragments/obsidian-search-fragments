import {
  CLIENT_NAME,
  DEFAULT_ENDPOINT,
  PAGE,
  PROTOCOL_VERSION,
  USER_AGENT,
  VERSION,
} from './constants'
import { fetchTransport, headerValue, type HttpTransport } from './http'
import { mapElement, type MappedPoint, type ScanElement } from './verdict'

export class LimitError extends Error {
  isLimit = true
  constructor(message = 'limit') {
    super(message)
    this.name = 'LimitError'
  }
}

export function isLimitSignal({
  status,
  text,
  message,
  result,
}: {
  status?: number
  text?: string
  message?: string
  result?: { content?: Array<{ text?: string }>; message?: string }
} = {}): boolean {
  if (status === 429) return true
  const blob = [text, message, result?.content?.[0]?.text, result?.message]
    .filter(Boolean)
    .join('\n')
  if (!blob) return false
  return /\[limit:|daily free limit|daily_limit_reached|quota_exceeded|rate_limited|capacity_reached|test_budget_exhausted|HTTP 429/i.test(
    blob,
  )
}

function parseRpc(text: string): {
  error?: { message?: string }
  result?: {
    isError?: boolean
    content?: Array<{ text?: string }>
    message?: string
  }
} | null {
  try {
    return JSON.parse(text)
  } catch {
    const m = String(text || '').match(/data: (\{.*\})/)
    const payload = m?.[1]
    return payload ? JSON.parse(payload) : null
  }
}

export function createMcpClient({
  transport,
  fetchImpl,
  endpoint = DEFAULT_ENDPOINT,
  apiKey = '',
  runTag = '',
}: {
  transport?: HttpTransport
  fetchImpl?: typeof fetch
  endpoint?: string
  apiKey?: string
  runTag?: string
} = {}) {
  const send = transport ?? fetchTransport(fetchImpl ?? fetch)
  let sessionId = ''
  let nextId = 1
  let initialized = false

  function headers(): Record<string, string> {
    const h: Record<string, string> = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'user-agent': USER_AGENT,
    }
    if (apiKey) h.authorization = `Bearer ${apiKey}`
    if (sessionId) h['mcp-session-id'] = sessionId
    if (runTag) h['x-sf-exclude-graph'] = '1'
    return h
  }

  async function rpc(
    method: string,
    params: Record<string, unknown>,
    { notification = false } = {},
  ) {
    const body = notification
      ? { jsonrpc: '2.0', method, params }
      : { jsonrpc: '2.0', id: nextId++, method, params }
    const res = await send(endpoint, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
    })
    const sid =
      headerValue(res.headers, 'mcp-session-id') || headerValue(res.headers, 'Mcp-Session-Id')
    if (sid) sessionId = sid
    const text = await res.text()
    if (notification) return { status: res.status, text }
    const msg = parseRpc(text)
    if (isLimitSignal({ status: res.status, text, message: msg?.error?.message, result: msg?.result })) {
      throw new LimitError(msg?.result?.content?.[0]?.text || msg?.error?.message || text || `HTTP ${res.status}`)
    }
    if (!msg) throw new Error(`Search Fragments: unexpected response (HTTP ${res.status})`)
    if (msg.error) throw new Error(`Search Fragments: ${msg.error.message}`)
    return { status: res.status, msg, text }
  }

  async function initialize() {
    if (initialized) return
    await rpc('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: CLIENT_NAME, version: VERSION },
    })
    try {
      await rpc('notifications/initialized', {}, { notification: true })
    } catch {
      // Session still works if the notification is declined.
    }
    initialized = true
  }

  async function callTool(name: string, args: Record<string, unknown>) {
    await initialize()
    const rpcResult = await rpc('tools/call', { name, arguments: args })
    const msg = rpcResult.msg
    if (!msg) throw new Error('Search Fragments: empty result')
    const result = msg.result ?? {}
    if (result.isError) {
      const errText = result.content?.[0]?.text || 'Search Fragments: tool error'
      if (isLimitSignal({ text: errText, result })) throw new LimitError(errText)
      throw new Error(errText)
    }
    const out = result.content?.[0]?.text ?? ''
    try {
      return JSON.parse(out)
    } catch {
      if (isLimitSignal({ text: out })) throw new LimitError(out)
      throw new Error(out || 'Search Fragments: empty result')
    }
  }

  async function scanDocument(document: string): Promise<MappedPoint[]> {
    const all: ScanElement[] = []
    for (let offset = 0; ; offset += PAGE) {
      const args: Record<string, unknown> = { document, offset }
      if (runTag) args.run_tag = runTag
      const r = await callTool('scan_document', args)
      const elements: ScanElement[] = r.elements ?? []
      all.push(...elements)
      const extracted = r.counts?.extracted ?? 0
      if (offset + PAGE >= extracted || !elements.length) break
    }
    return all.map(mapElement)
  }

  return {
    initialize,
    callTool,
    scanDocument,
    get sessionId() {
      return sessionId
    },
  }
}
