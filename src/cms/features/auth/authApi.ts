const AUTH_API_URL =
  import.meta.env.VITE_AUTH_API_URL ||
  (import.meta.env.DEV ? '/api/auth' : 'https://superapp.sga-cakrawala.org/auth/v1')

export class AuthApiError extends Error {
  readonly status?: number

  constructor(
    message: string,
    status?: number,
  ) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
  }
}

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function getToken(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const data = isRecord(payload.data) ? payload.data : undefined
  const session = isRecord(payload.session) ? payload.session : undefined
  const dataSession = data && isRecord(data.session) ? data.session : undefined
  const tokens = isRecord(payload.tokens) ? payload.tokens : undefined
  const dataTokens = data && isRecord(data.tokens) ? data.tokens : undefined
  const access = tokens && isRecord(tokens.access) ? tokens.access : undefined
  const dataAccess = dataTokens && isRecord(dataTokens.access) ? dataTokens.access : undefined

  return (
    getString(payload.token) ??
    getString(payload.accessToken) ??
    getString(payload.access_token) ??
    getString(data?.token) ??
    getString(data?.accessToken) ??
    getString(data?.access_token) ??
    getString(session?.token) ??
    getString(dataSession?.token) ??
    getString(access?.token) ??
    getString(dataAccess?.token)
  )
}

function getMessage(payload: unknown): string | undefined {
  if (!isRecord(payload)) return getString(payload)
  return (
    getString(payload.message) ??
    getString(payload.error) ??
    (isRecord(payload.data)
      ? getString(payload.data.message) ?? getString(payload.data.error)
      : undefined)
  )
}

async function readPayload(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined

  try {
    return JSON.parse(text) as unknown
  } catch (error) {
    if (error instanceof SyntaxError) return text
    throw error
  }
}

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`${AUTH_API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...init.headers,
    },
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new AuthApiError(
      getMessage(payload) ?? `Permintaan Auth API gagal (HTTP ${response.status}).`,
      response.status,
    )
  }

  if (isRecord(payload) && payload.success === false) {
    throw new AuthApiError(getMessage(payload) ?? 'Autentikasi ditolak.')
  }

  return payload
}

export async function getCurrentSession(accessToken?: string): Promise<unknown> {
  return request('/access/session', {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  })
}

export async function signIn(email: string, password: string) {
  const payload = await request('/access/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  const accessToken = getToken(payload)
  const session = await getCurrentSession(accessToken)

  return { accessToken, session }
}

export async function signOut(accessToken?: string): Promise<void> {
  await request('/access/sign-out', {
    method: 'POST',
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  })
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Tidak dapat terhubung ke Auth API. Periksa koneksi lalu coba lagi.'
}
