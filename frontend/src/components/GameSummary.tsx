import { useEffect, useRef, useState } from 'react'
import type { Game } from '../types/game'
import { getGameSummary } from '../services/summary'
import type { GameSummary as GameSummaryData } from '../services/summary'

type Props = {
    games: Game[]
}

type SummaryState =
    | { status: 'idle' }
    | { status: 'pending' }
    | { status: 'success'; data: GameSummaryData }
    | { status: 'error'; message: string }

export function GameSummary({ games }: Props) {
    const [state, setState] = useState<SummaryState>({
        status: 'idle',
    })

    const requestId = useRef(0)

    // При изменении исходного списка старый результат становится неактуальным.
    useEffect(() => {
        requestId.current += 1
        setState({ status: 'idle' })
    }, [games])

    async function handleCalculate() {
        if (state.status === 'pending') return

        const currentRequest = ++requestId.current

        setState({ status: 'pending' })

        try {
            const data = await getGameSummary(games)

            if (currentRequest === requestId.current) {
                setState({ status: 'success', data })
            }
        } catch (error: unknown) {
            if (currentRequest !== requestId.current) return

            const message = error instanceof TypeError
                ? 'API сводки недоступен. Проверьте, запущен ли backend. Работа с играми через Supabase продолжает работать.'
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
                disabled={state.status === 'pending'}
            >
                {state.status === 'pending'
                    ? 'Рассчитываем...'
                    : 'Рассчитать'}
            </button>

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
