import express from 'express'
import cors from 'cors'
import type { ErrorRequestHandler } from 'express'

import { HttpError, parseSummaryBody } from './parser.js'
import { calculateGameSummary } from './summary.js'

const app = express()
const port = Number(process.env.PORT ?? 3000)

const frontendOrigin =
    process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

app.use(cors({
    origin: frontendOrigin,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
}))

app.use(express.json({ limit: '100kb' }))

// Проверка работоспособности сервера
app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
})

// Расчёт сводки
app.post('/api/summary/:kind', (request, response) => {
    if (request.params.kind !== 'games') {
        throw new HttpError(404, 'NOT_FOUND', 'Вид сводки не найден')
    }

    const items = parseSummaryBody(request.body)
    const data = calculateGameSummary(items)

    response.status(200).json({ data })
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

app.listen(port, () => {
    console.log(`Backend server is running on port ${port}`)
})