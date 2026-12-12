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


export type CreateGameInput = {
    genreId: string
    title: string
    description: string
    status: 'unplayed' | 'in_progress' | 'complete'
}

export function parseCreateGame(value: unknown): CreateGameInput {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Ожидается JSON-объект'
        )
    }

    const body = value as Record<string, unknown>

    if ('owner_id' in body || 'id' in body || 'created_at' in body) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Переданы запрещённые поля'
        )
    }

    function requiredString(
        field: string,
        maxLength: number
    ): string {
        const value = body[field]

        if (typeof value !== 'string') {
            throw new HttpError(
                400,
                'VALIDATION_ERROR',
                `Поле ${field} должно быть строкой`
            )
        }

        const normalized = value.trim()

        if (!normalized) {
            throw new HttpError(
                400,
                'VALIDATION_ERROR',
                `Поле ${field} обязательно`
            )
        }

        if (normalized.length > maxLength) {
            throw new HttpError(
                400,
                'VALIDATION_ERROR',
                `Поле ${field} слишком длинное`
            )
        }

        return normalized
    }

    const title = requiredString('title', 120)
    const description = requiredString('description', 2000)
    const genreId = requiredString('genreId', 64)

    const status = body.status

    if (
        status !== 'unplayed' &&
        status !== 'in_progress' &&
        status !== 'complete'
    ) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Недопустимый статус игры'
        )
    }

    return {
        genreId,
        title,
        description,
        status,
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