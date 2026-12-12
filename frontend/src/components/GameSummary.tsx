
import { useEffect, useRef, useState } from 'react'
import type { Game } from '../types/game'
import { getGameSummary } from '../services/summary'
import type { GameSummary as GameSummaryData } from '../services/summary'
import { useAuth } from '../hooks/useAuth'

type Props = {
    games: Game[]
}

type SummaryState =
    | { status: 'idle' }
    | { status: 'pending' }
    | { status: 'success'; data: GameSummaryData }
    | { status: 'error'; message: string }

function getDateRange() {
    const to = new Date()
    const from = new Date(to)

    from.setUTCDate(from.getUTCDate() - 365)

    return {
        from: from.toISOString().slice(0, 10),
        to: to.toISOString().slice(0, 10),
    }
}

export function GameSummary({ games }: Props) {
    const auth = useAuth()

    const [state, setState] = useState<SummaryState>({
        status: 'idle',
    })

    const requestId = useRef(0)

    useEffect(() => {
        requestId.current += 1
        setState({ status: 'idle' })
    }, [games])

    async function handleCalculate() {
        if (state.status === 'pending') return

        if (auth.status !== 'authenticated') {
            setState({
                status: 'error',
                message: 'Необходимо войти в аккаунт.',
            })
            return
        }

        const currentRequest = ++requestId.current

        setState({ status: 'pending' })

        try {
            const { from, to } = getDateRange()

            const data = await getGameSummary(
                auth.session.access_token,
                from,
                to,
            )

            if (currentRequest === requestId.current) {
                setState({ status: 'success', data })
            }
        } catch (error: unknown) {
            if (currentRequest !== requestId.current) return

            const message = error instanceof TypeError
                ? 'API сводки недоступен. Проверьте, запущен ли backend.'
                : error instanceof Error
                    ? error.message
                    : 'Не удалось рассчитать сводку.'

            setState({ status: 'error', message })
        }
    }

    return (
        <section>
            <h2>Сводка игровой библиотеки</h2>

            <button
                type="button"
                onClick={handleCalculate}
                disabled={
                    state.status === 'pending' ||
                    auth.status !== 'authenticated'
                }
            >
                {state.status === 'pending'
                    ? 'Рассчитываем...'
                    : 'Рассчитать'}
            </button>

            {auth.status === 'checking' && (
                <p>Проверка авторизации...</p>
            )}

            {auth.status === 'guest' && (
                <p>Для расчёта сводки необходимо войти в аккаунт.</p>
            )}

            {state.status === 'idle' && (
                <p>Сводка ещё не рассчитана.</p>
            )}

            {state.status === 'pending' && (
                <p role="status">Выполняется расчёт сводки...</p>
            )}

            {state.status === 'error' && (
                <p role="alert">{state.message}</p>
            )}

            {state.status === 'success' && (
                <div>
                    <p>Всего игр: {state.data.total}</p>
                    <p>Пройдено: {state.data.completed}</p>
                    <p>
                        Доля пройденных: {state.data.completionRate}%
                    </p>
                </div>
            )}
        </section>
    )
}
