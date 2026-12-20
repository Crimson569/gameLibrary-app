export const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')

if (!apiBaseUrl) {
    throw new Error('Не настроена переменная VITE_API_BASE_URL')
}

export class ApiError extends Error {
    public readonly status: number
    public readonly details: unknown

    constructor(status: number, details: unknown) {
        let message = `Ошибка API: ${status}`

        if (status === 401) {
            message = 'Необходимо повторно войти в аккаунт.'
        } else if (status === 400) {
            message = 'Проверьте корректность введённых данных.'
        } else if (status === 404) {
            message = 'Запрашиваемый ресурс не найден.'
        } else if (status === 409) {
            message = 'Такая запись уже существует.'
        } else if (status >= 500) {
            message = 'Ошибка сервера. Попробуйте позже.'
        }

        if (
            status !== 401 &&
            status < 500 &&
            details &&
            typeof details === 'object' &&
            'message' in details &&
            typeof details.message === 'string'
        ) {
            message = details.message
        }

        super(message)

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

    let response: Response

    try {
        response = await fetch(`${apiBaseUrl}${path}`, {
            ...init,
            headers,
        })
    } catch {
        throw new Error(
            'API недоступен. Проверьте подключение и попробуйте снова.'
        )
    }

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
        throw new ApiError(response.status, payload?.error)
    }

    return payload.data as T
}