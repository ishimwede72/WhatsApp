export type ApiEnvelope<T> = { data: T | null; error: { code: string; message: string; fields?: Record<string, string>; requestId?: string } | null; meta?: Record<string, unknown> }

export class ApiClientError extends Error {
  code: string
  fields?: Record<string, string>
  status: number
  constructor(status: number, error: NonNullable<ApiEnvelope<unknown>['error']>) {
    super(error.message)
    this.status = status
    this.code = error.code
    this.fields = error.fields
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const headers = new Headers(init?.headers)
  if (init?.body && !(init.body instanceof FormData) && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }
  const res = await fetch(path, { ...init, headers, credentials: 'same-origin' })
  if (res.status === 204) return { data: undefined as T }
  let json: ApiEnvelope<T>
  try {
    json = (await res.json()) as ApiEnvelope<T>
  } catch {
    throw new ApiClientError(res.status, { code: 'internal_error', message: 'Unexpected server response' })
  }
  if (!res.ok || json.error) {
    throw new ApiClientError(res.status, json.error ?? { code: 'internal_error', message: 'Request failed' })
  }
  return { data: json.data as T, meta: json.meta }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body ?? {}) }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'DELETE', body: body === undefined ? undefined : JSON.stringify(body) }),
  upload: async <T>(path: string, form: FormData, onProgress?: (pct: number) => void) =>
    new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', path)
      xhr.withCredentials = true
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
      }
      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText) as ApiEnvelope<T>
          if (xhr.status >= 200 && xhr.status < 300 && !json.error) resolve(json.data as T)
          else reject(new ApiClientError(xhr.status, json.error ?? { code: 'internal_error', message: 'Upload failed' }))
        } catch {
          reject(new ApiClientError(xhr.status, { code: 'internal_error', message: 'Upload failed' }))
        }
      }
      xhr.onerror = () => reject(new ApiClientError(0, { code: 'internal_error', message: 'Network error during upload' }))
      xhr.send(form)
    }),
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiClientError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong'
}
