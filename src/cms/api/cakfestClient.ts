const CAKFEST_API_URL =
  import.meta.env.VITE_CAKFEST_API_URL ||
  (import.meta.env.DEV ? '/api/cakfest' : 'https://superapp.sga-cakrawala.org/cakfest/v1')

type JsonRecord = Record<string, unknown>

type CakfestRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  accessToken?: string | null
  body?: unknown
  signal?: AbortSignal
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getMessage(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined
  if (typeof payload.message === 'string') return payload.message
  if (typeof payload.error === 'string') return payload.error
  return undefined
}

export async function requestCakfest(
  path: string,
  { method = 'GET', accessToken, body, signal }: CakfestRequestOptions = {},
): Promise<unknown> {
  if (method !== 'GET' && !accessToken) {
    throw new Error('Token akses tidak tersedia. Silakan login ulang sebelum menambahkan data.')
  }

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${CAKFEST_API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new Error('Tidak dapat terhubung ke Cakfest API. Periksa koneksi dan konfigurasi server.', {
      cause: error,
    })
  }

  const text = await response.text()
  let payload: unknown
  try {
    payload = text ? (JSON.parse(text) as unknown) : undefined
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Cakfest API mengembalikan respons yang bukan JSON valid.', { cause: error })
    }
    throw error
  }

  if (!response.ok) {
    throw new Error(getMessage(payload) ?? `Permintaan Cakfest API gagal (HTTP ${response.status}).`)
  }
  if (!isRecord(payload) || payload.success !== true) {
    throw new Error(getMessage(payload) ?? 'Format respons Cakfest API tidak sesuai dokumentasi.')
  }

  return payload.data
}
