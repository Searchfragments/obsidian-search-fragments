export type HttpResponse = {
  status: number
  headers: { get(name: string): string | null }
  text(): Promise<string>
}

export type HttpRequest = {
  method: string
  headers: Record<string, string>
  body: string
}

export type HttpTransport = (url: string, init: HttpRequest) => Promise<HttpResponse>

export function headerValue(
  headers: Record<string, string> | { get?(name: string): string | null } | undefined,
  name: string,
): string | null {
  if (!headers) return null
  if ('get' in headers && typeof headers.get === 'function') {
    return headers.get(name) ?? headers.get(name.toLowerCase()) ?? null
  }
  const record = headers as Record<string, string>
  const key = Object.keys(record).find((k) => k.toLowerCase() === name.toLowerCase())
  return key ? record[key] ?? null : null
}
