const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://vrticicr.onrender.com/api').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors || {}
  }
}

export async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

  const responseText = await response.text()
  let result = null
  if (responseText) {
    try {
      result = JSON.parse(responseText)
    } catch {
      if (response.ok) throw new Error('Server je vratio odgovor koji nije moguće pročitati.')
    }
  }

  if (!response.ok) {
    const message = result?.message || result?.error || `Zahtjev nije uspio (${response.status}).`
    throw new ApiError(message, response.status, result?.errors)
  }

  return result
}
