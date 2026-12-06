
import { useState } from 'react'
import { Link } from 'react-router'
import { GameCard } from '../components/GameCard'
import { GameFiltersForm } from '../components/GameFiltersForm'
import { GameSummary } from '../components/GameSummary'
import type { Game } from '../types/game'
import type { GameFilters } from '../services/gameFilters'
import { emptyGameFilters } from '../services/gameFilters'

type GamesPageProps = {
    games: Game[]
    appliedFilters: GameFilters
    onApplyFilters: (filters: GameFilters) => Promise<void>
}

export function GamesPage({
    games,
    appliedFilters,
    onApplyFilters,
}: GamesPageProps) {
    const [pending, setPending] = useState(false)
    const [error, setError] = useState('')

    const hasFilters =
        appliedFilters.query !== '' ||
        appliedFilters.status !== 'all' ||
        appliedFilters.genreId !== 'all'

    async function handleApply(filters: GameFilters) {
        if (pending) return

        setPending(true)
        setError('')

        try {
            await onApplyFilters(filters)
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Не удалось применить фильтры.'
            )
        } finally {
            setPending(false)
        }
    }

    return (
        <section>
            <h1>Мои игры</h1>

            <GameSummary games={games} />

            <Link to="/games/new">Добавить игру</Link>

            <GameFiltersForm
                value={appliedFilters}
                pending={pending}
                onApply={handleApply}
            />

            {error ? (
                <div role="alert">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => handleApply(appliedFilters)}
                        disabled={pending}
                    >
                        Повторить
                    </button>
                </div>
            ) : pending ? (
                <p role="status">Загружаем игры...</p>
            ) : games.length === 0 ? (
                hasFilters ? (
                    <div>
                        <p>По заданным фильтрам игры не найдены.</p>
                        <button
                            type="button"
                            onClick={() => handleApply(emptyGameFilters)}
                        >
                            Сбросить фильтры
                        </button>
                    </div>
                ) : (
                    <div>
                        <p>У тебя пока нет игр. Добавь свою первую игру!</p>
                        <Link to="/games/new">Добавить игру</Link>
                    </div>
                )
            ) : (
                <div className="game-list">
                    {games.map((game) => (
                        <GameCard key={game.id} game={game} />
                    ))}
                </div>
            )}
        </section>
    )
}
