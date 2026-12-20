export const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')

if (!apiBaseUrl) {
    throw new Error('Не настроена переменная VITE_API_BASE_URL')
}

export class ApiError extends Error {
    public readonly status: number
    public readonly details: unknown

    constructor(status: number, details: unknown) {
        super(`API request failed with status ${status}`)
        this.name = 'ApiError'
        this.status = status
        this.details = details
    }
}

export async function apiFetch<T>(
    path: string,
    accessToken: string,
    init: RequestInit = {},
): Promise<T> {
    const headers = new Headers(init.headers)

    headers.set('Content-Type', 'application/json')
    headers.set('Authorization', `Bearer ${accessToken}`)

    const response = await fetch(`${apiBaseUrl}${path}`, {
        ...init,
        headers,
    })

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
        throw new ApiError(response.status, payload?.error)
    }

    return payload.data as T
}
