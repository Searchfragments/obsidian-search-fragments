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
  if (typeof (headers as { get?: unknown }).get === 'function') {
    const getter = headers as { get(name: string): string | null }
    return getter.get(name) ?? getter.get(name.toLowerCase()) ?? null
  }
  const record = headers as Record<string, string>
  const key = Object.keys(record).find((k) => k.toLowerCase() === name.toLowerCase())
  return key ? record[key] ?? null : null
}

export function fetchTransport(fetchImpl: typeof fetch = fetch): HttpTransport {
  return async (url, init) => {
    const res = await fetchImpl(url, {
      method: init.method,
      headers: init.headers,
      body: init.body,
    })
    return {
      status: res.status,
      headers: {
        get(name: string) {
          return res.headers.get(name)
        },
      },
      async text() {
        return res.text()
      },
    }
  }
}
