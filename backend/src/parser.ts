import type { SummaryGame } from './summary.js'

export class HttpError extends Error {
    constructor(
        public status: number,
        public code: string,
        message: string
    ) {
        super(message)
        this.name = 'HttpError'
    }
}

const allowedStatuses = [
    'in_progress',
    'complete',
    'unplayed',
] as const

function isSummaryGame(value: unknown): value is SummaryGame {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false
    }

    const game = value as Record<string, unknown>

    return (
        typeof game.status === 'string' &&
        allowedStatuses.includes(
            game.status as typeof allowedStatuses[number]
        )
    )
}

export function parseSummaryBody(value: unknown): SummaryGame[] {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Ожидается JSON-объект'
        )
    }

    const items = (value as { items?: unknown }).items

    if (!Array.isArray(items) || items.length > 500) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'items должен быть массивом до 500 элементов'
        )
    }

    if (!items.every(isSummaryGame)) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Проверьте поля элементов'
        )
    }

    return items
}