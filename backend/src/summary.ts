export type SummaryGame = {
    status: 'in_progress' | 'complete' | 'unplayed'
}

export type GameSummary = {
    total: number
    completed: number
    completionRate: number
}

export function calculateGameSummary(
    items: SummaryGame[]
): GameSummary {
    const total = items.length
    const completed = items.filter(
        (game) => game.status === 'complete'
    ).length

    return {
        total,
        completed,
        completionRate: total === 0
            ? 0
            : Math.round((completed / total) * 100),
    }
}