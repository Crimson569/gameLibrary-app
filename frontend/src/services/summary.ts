import type { Game } from '../types/game'

export type GameSummary = {
    total: number
    completed: number
    completionRate: number
}

export async function getGameSummary(items: Game[]): Promise<GameSummary> {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

    const response = await fetch(`${apiBaseUrl}/api/summary/games`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            items: items.map(({ status }) => ({ status })),
        }),
    })

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
        throw new Error(
            payload?.error?.message ?? `Ошибка API: ${response.status}`
        )
    }

    return payload.data as GameSummary
}