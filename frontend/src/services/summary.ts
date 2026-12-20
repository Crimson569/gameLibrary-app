import { apiFetch } from './api'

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

    const params = new URLSearchParams({ from, to })

    return apiFetch<GameSummary>(
        `/api/summary?${params.toString()}`,
        accessToken,
        {
            method: 'GET',
        }
    )
}