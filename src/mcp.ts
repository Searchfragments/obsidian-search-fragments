import {
  CLIENT_NAME,
  DEFAULT_ENDPOINT,
  PAGE,
  PROTOCOL_VERSION,
  USER_AGENT,
  VERSION,
} from './constants'
import type { HttpTransport } from './http'
import { headerValue } from './http'
import { asNumber, asString, isRecord, parseJson } from './parse'
import { asScanElement, mapElement, type MappedPoint, type ScanElement } from './verdict'

export class LimitError extends Error {
  isLimit = true
  constructor(message = 'limit') {
    super(message)
    this.name = 'LimitError'
  }
}

export type RpcContent = {
  text?: string
}

export type RpcResult = {
  isError?: boolean
  content?: RpcContent[]
  message?: string
}

export type RpcError = {
  message?: string
}

export type RpcMessage = {
  error?: RpcError
  result?: RpcResult
}

export type ScanDocumentResult = {
  elements: ScanElement[]
  extracted: number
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
  result?: RpcResult
} = {}): boolean {
  if (status === 429) return true
  const blob = [text, message, result?.content?.[0]?.text, result?.message]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join('\n')
  if (!blob) return false
  return /\[limit:|daily free limit|daily_limit_reached|quota_exceeded|rate_limited|capacity_reached|test_budget_exhausted|HTTP 429/i.test(
    blob,
  )
}

function asRpcContent(value: unknown): RpcContent | undefined {
  if (!isRecord(value)) return undefined
  return { text: asString(value.text) }
}

function asRpcResult(value: unknown): RpcResult | undefined {
  if (!isRecord(value)) return undefined
  const content = Array.isArray(value.content)
    ? value.content.map(asRpcContent).filter((item): item is RpcContent => item !== undefined)
    : undefined
  return {
    isError: value.isError === true,
    content,
    message: asString(value.message),
  }
}

export function asRpcMessage(value: unknown): RpcMessage | null {
  if (!isRecord(value)) return null
  const error = isRecord(value.error) ? { message: asString(value.error.message) } : undefined
  return {
    error,
    result: asRpcResult(value.result),
  }
}

function parseRpcPayload(text: string): unknown {
  try {
    return parseJson(text)
  } catch {
    const match = text.match(/data: (\{.*\})/)
    const payload = match?.[1]
    if (!payload) return null
    try {
      return parseJson(payload)
    } catch {
      return null
    }
  }
}

function parseRpc(text: string): RpcMessage | null {
  return asRpcMessage(parseRpcPayload(text))
}

export function asScanDocumentResult(value: unknown): ScanDocumentResult {
  if (!isRecord(value)) {
    return { elements: [], extracted: 0 }
  }
  const rawElements = Array.isArray(value.elements) ? value.elements : []
  const elements = rawElements
    .map(asScanElement)
    .filter((item): item is ScanElement => item !== null)
  const counts = isRecord(value.counts) ? value.counts : undefined
  const extracted = asNumber(counts?.extracted) ?? elements.length
  return { elements, extracted }
}

export function createMcpClient({
  transport,
  endpoint = DEFAULT_ENDPOINT,
  apiKey = '',
  runTag = '',
}: {
  transport: HttpTransport
  endpoint?: string
  apiKey?: string
  runTag?: string
}) {
  const send = transport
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
  ): Promise<{ status: number; text: string; msg: RpcMessage | null }> {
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
    if (notification) return { status: res.status, text, msg: null }
    const msg = parseRpc(text)
    if (isLimitSignal({ status: res.status, text, message: msg?.error?.message, result: msg?.result })) {
      throw new LimitError(msg?.result?.content?.[0]?.text || msg?.error?.message || text || `HTTP ${res.status}`)
    }
    if (!msg) throw new Error(`Search Fragments: unexpected response (HTTP ${res.status})`)
    if (msg.error) throw new Error(`Search Fragments: ${msg.error.message ?? 'request failed'}`)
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

  async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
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
      return parseJson(out)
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
      const parsed = asScanDocumentResult(await callTool('scan_document', args))
      all.push(...parsed.elements)
      if (offset + PAGE >= parsed.extracted || !parsed.elements.length) break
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
