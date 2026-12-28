export function jsonResponse(body, { status = 200, headers = {} } = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        const key = Object.keys(headers).find((k) => k.toLowerCase() === String(name).toLowerCase())
        return key ? headers[key] : null
      },
    },
    async text() {
      return text
    },
  }
}

export function scanResult(elements, extracted = elements.length) {
  return {
    summary: 'ok',
    counts: { extracted },
    elements,
    support: {},
    not_reachable_means:
      'Not reachable means this search reached nothing to continue from, not that it does not exist.',
  }
}

export function toolOk(payload) {
  return { jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: JSON.stringify(payload) }] } }
}

export function initOk() {
  return {
    jsonrpc: '2.0',
    id: 1,
    result: {
      protocolVersion: '2025-11-25',
      capabilities: { tools: {} },
      serverInfo: { name: 'search-fragments-mcp', version: '0' },
    },
  }
}

export function recorder(handler) {
  const calls = []
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body)
    calls.push({ url, headers: init.headers, body })
    return handler({ url, init, body, calls })
  }
  return { calls, fetchImpl }
}

export function fetchTransport(fetchImpl) {
  return async (url, init) => {
    const res = await fetchImpl(url, {
      method: init.method,
      headers: init.headers,
      body: init.body,
    })
    return {
      status: res.status,
      headers: {
        get(name) {
          return res.headers.get(name)
        },
      },
      async text() {
        return res.text()
      },
    }
  }
}
