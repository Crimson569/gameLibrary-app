
export type GameSummary = {
    total: number
    completed: number
    completionRate: number
}

export async function getGameSummary(
    accessToken: string,
    from: string,
    to: string
): Promise<GameSummary> {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

    const params = new URLSearchParams({ from, to })

    const response = await fetch(
        `${apiBaseUrl}/api/summary?${params.toString()}`,
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        }
    )

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
        throw new Error(
            payload?.error?.message ?? `Ошибка API: ${response.status}`
        )
    }

    return payload.data as GameSummary
}
