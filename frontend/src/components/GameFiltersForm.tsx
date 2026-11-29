import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import type { GameFilters } from '../services/gameFilters'
import { emptyGameFilters } from '../services/gameFilters'
import type { GameStatus } from '../types/game'
import { useGenres } from '../hooks/useGenres'

type Props = {
    value: GameFilters
    pending: boolean
    onApply: (filters: GameFilters) => void
}

export function GameFiltersForm(props: Props) {
    const [draft, setDraft] = useState<GameFilters>(() => ({
        ...props.value,
    }))

    const { load, retry } = useGenres()

    useEffect(() => {
        setDraft({ ...props.value })
    }, [props.value])

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (props.pending) return

        props.onApply({
            ...draft,
            query: draft.query.trim(),
        })
    }

    function handleReset() {
        if (props.pending) return

        setDraft({ ...emptyGameFilters })
        props.onApply(emptyGameFilters)
    }

    return (
        <form onSubmit={handleSubmit}>
            <label htmlFor="game-search">
                Поиск по названию
                <input
                    id="game-search"
                    type="search"
                    maxLength={100}
                    placeholder="Введите название игры..."
                    value={draft.query}
                    onChange={(event) =>
                        setDraft({
                            ...draft,
                            query: event.target.value,
                        })
                    }
                />
            </label>

            <label htmlFor="game-filter-status">
                Статус
                <select
                    id="game-filter-status"
                    value={draft.status}
                    onChange={(event) =>
                        setDraft({
                            ...draft,
                            status: event.target.value as GameStatus | 'all',
                        })
                    }
                >
                    <option value="all">Все</option>
                    <option value="unplayed">Запланировано</option>
                    <option value="in_progress">В процессе</option>
                    <option value="complete">Пройдено</option>
                </select>
            </label>

            <label htmlFor="game-filter-genre">
                Жанр
                <select
                    id="game-filter-genre"
                    value={draft.genreId}
                    disabled={load.status !== 'success'}
                    onChange={(event) =>
                        setDraft({
                            ...draft,
                            genreId: event.target.value,
                        })
                    }
                >
                    <option value="all">Все жанры</option>

                    {load.status === 'success' &&
                        load.data.map((genre) => (
                            <option key={genre.id} value={genre.id}>
                                {genre.name}
                            </option>
                        ))}
                </select>
            </label>

            {load.status === 'loading' && (
                <p role="status">Загружаем жанры...</p>
            )}

            {load.status === 'error' && (
                <div>
                    <p role="alert">{load.message}</p>
                    <button type="button" onClick={retry}>
                        Повторить загрузку жанров
                    </button>
                </div>
            )}

            <button type="submit" disabled={props.pending}>
                {props.pending ? 'Применяем...' : 'Применить фильтры'}
            </button>

            <button
                type="button"
                onClick={handleReset}
                disabled={props.pending}
            >
                Сбросить
            </button>
        </form>
    )
}