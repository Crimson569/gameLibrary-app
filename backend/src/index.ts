import express from 'express'
import cors from 'cors'
import type { ErrorRequestHandler } from 'express'
import { config } from './config.js'

import {
    HttpError,
    parseCreateGame,
} from './parser.js'
import { calculateGameSummary } from './summary.js'
import { requireUser } from './middleware/requireUser.js'
import { createUserClient } from './supabaseUser.js'

const app = express()
const port = config.port
const frontendOrigin = config.frontendOrigin

const gameColumns = `
    id,
    owner_id,
    genre_id,
    title,
    description,
    status,
    created_at
`

app.use(cors({
    origin: frontendOrigin,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
}))

app.use(express.json({ limit: '100kb' }))

// Проверка работоспособности сервера
app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
})

// Создание игры через Node API

app.post('/api/games', requireUser, async (request, response, next) => {
    try {
        const input = parseCreateGame(request.body)
        const { token, userId } = response.locals.auth
        const supabase = createUserClient(token)

        const { data, error } = await supabase
            .from('games')
            .insert({
                owner_id: userId,
                genre_id: input.genreId,
                title: input.title,
                description: input.description,
                status: input.status,
            })
            .select(`
                id,
                owner_id,
                genre_id,
                title,
                description,
                status,
                created_at
            `)
            .single()

        if (error) {
            throw mapSupabaseError(error)
        }

        const { data: genre, error: genreError } = await supabase
            .from('genres')
            .select('id, name')
            .eq('id', data.genre_id)
            .single()

        if (genreError) {
            throw genreError
        }

        response.status(201).json({
            data: {
                ...data,
                genres: genre,
            },
        })
    } catch (error) {
        next(error)
    }
})


// Расчёт сводки

function parseDateRange(query: {
    from?: unknown
    to?: unknown
}): { from: string; toExclusive: string } {
    function parseDate(value: unknown, field: string): Date {
        if (
            typeof value !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(value)
        ) {
            throw new HttpError(
                400,
                'VALIDATION_ERROR',
                `Параметр ${field} должен иметь формат YYYY-MM-DD`
            )
        }

        const date = new Date(`${value}T00:00:00.000Z`)

        if (date.toISOString().slice(0, 10) !== value) {
            throw new HttpError(
                400,
                'VALIDATION_ERROR',
                `Некорректная дата ${field}`
            )
        }

        return date
    }

    const fromDate = parseDate(query.from, 'from')
    const toDate = parseDate(query.to, 'to')

    if (fromDate > toDate) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Дата начала периода не может быть позже даты окончания'
        )
    }

    const days = (toDate.getTime() - fromDate.getTime()) / 86_400_000

    if (days > 365) {
        throw new HttpError(
            400,
            'VALIDATION_ERROR',
            'Период не может превышать 366 дней'
        )
    }

    const toExclusive = new Date(toDate)
    toExclusive.setUTCDate(toExclusive.getUTCDate() + 1)

    return {
        from: fromDate.toISOString(),
        toExclusive: toExclusive.toISOString(),
    }
}

async function loadAllGamesForSummary(
    supabase: ReturnType<typeof createUserClient>,
    range: { from: string; toExclusive: string }
) {
    const pageSize = 500

    const result: { status: 'in_progress' | 'complete' | 'unplayed' }[] = []

    for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
            .from('games')
            .select('status')
            .gte('created_at', range.from)
            .lt('created_at', range.toExclusive)
            .range(from, from + pageSize - 1)

        if (error) {
            throw mapSupabaseError(error)
        }

        result.push(...data)

        if (data.length < pageSize) {
            return result
        }
    }
}

app.get('/api/summary', requireUser, async (request, response, next) => {
    try {
        const range = parseDateRange(request.query)
        const { token } = response.locals.auth
        const supabase = createUserClient(token)

        const items = await loadAllGamesForSummary(supabase, range)

        const summary = calculateGameSummary(items)

        response.status(200).json({ data: summary })
    } catch (error) {
        next(error)
    }
})


// Fallback для неизвестных маршрутов
app.use((_request, response) => {
    response.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: 'Маршрут не найден',
        },
    })
})

// Перевод ожидаемых ошибок Supabase
function mapSupabaseError(
    error: { code: string; message: string }
): Error {
    switch (error.code) {
        case '23505':
            return new HttpError(
                409,
                'CONFLICT',
                'Запись с такими данными уже существует'
            )

        case '23503':
            return new HttpError(
                400,
                'VALIDATION_ERROR',
                'Указанный жанр не найден'
            )

        case '23514':
        case '23502':
        case '22P02':
            return new HttpError(
                400,
                'VALIDATION_ERROR',
                'Данные игры не прошли проверку'
            )

        default:
            return new Error(error.message)
    }
}

// Обработчик ошибок
const errorHandler: ErrorRequestHandler = (
    error,
    _request,
    response,
    _next
) => {
    if (error instanceof HttpError) {
        response.status(error.status).json({
            error: {
                code: error.code,
                message: error.message,
            },
        })
        return
    }

        // Тело запроса превышает допустимый размер
    if (
        error instanceof Error &&
        'status' in error &&
        error.status === 413 &&
        'type' in error &&
        error.type === 'entity.too.large'
    ) {
        response.status(413).json({
            error: {
                code: 'PAYLOAD_TOO_LARGE',
                message: 'Размер тела запроса превышает допустимый лимит',
            },
        })
        return
    }

    // Ошибка разбора JSON от express.json()
    if (
        error instanceof SyntaxError &&
        'status' in error &&
        error.status === 400 &&
        'type' in error &&
        error.type === 'entity.parse.failed'
    ) {
        response.status(400).json({
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Некорректный JSON',
            },
        })
        return
    }

    console.error(error)

    response.status(500).json({
        error: {
            code: 'INTERNAL_ERROR',
            message: 'Ошибка сервера',
        },
    })
}

app.use(errorHandler)

app.listen(port, config.host, () => {
    console.log(
        `API is listening on ${config.host}:${port}`
    )
})