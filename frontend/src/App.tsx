import { Navigate, Outlet, Routes, Route } from 'react-router'
import './App.css'
import AppLayout from './app/AppLayout'
import { NotFoundPage } from './pages/NotFoundPage'
import { GameDetailsPage } from './pages/GameDetailsPage'
import { NewGamePage } from './pages/NewGamePage'
import { GamesPage } from './pages/GamesPage'
import { useState, useEffect } from 'react'
import type { Game, GameDraft } from './types/game'
import { EditGamePage } from './pages/EditGamePage'
import { useAuth } from './hooks/useAuth'
import AuthPage from './pages/AuthPage'
import { RequireAuth } from './auth/RequireAuth'
import { getGames, createGame as createGameRequest, updateGame as updateGameRequest, deleteGame as deleteGameRequest } from './services/games'
import { type GameFilters, emptyGameFilters } from './services/gameFilters'


export default function App() {
    const auth = useAuth()
    const userId = auth.status === 'authenticated' ? auth.session.user.id : null

    const [games, setGames] = useState<Game[]>([])
    const [filteredGames, setFilteredGames] = useState<Game[]>([])
    const [appliedFilters, setAppliedFilters] =
        useState<GameFilters>(emptyGameFilters)
    const [loadedFor, setLoadedFor] = useState<string | null>(null)
    const [loadError, setLoadError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const loading = userId !== null && loadedFor !== userId && loadError === ''

    useEffect(() => {
        setGames([])
        setFilteredGames([])
        setAppliedFilters(emptyGameFilters)
        setLoadedFor(null)
        setLoadError('')
        if (userId === null) return

        let active = true
        getGames({ query: '', status: 'all', genreId: 'all' })
            .then((list) => {
                if (!active) return
                setGames(list)
                setFilteredGames(list)
                setLoadedFor(userId)
            })
            .catch((err: unknown) => {
                if (!active) return
                setLoadError(err instanceof Error ? err.message : 'Не удалось загрузить игры.')
            })
        return () => { active = false }
    }, [userId, reloadKey])

    async function refreshGameLists(): Promise<void> {
        const [allGames, filtered] = await Promise.all([
            getGames(emptyGameFilters),
            getGames(appliedFilters),
        ])

        setGames(allGames)
        setFilteredGames(filtered)
    }

    async function createGame(draft: GameDraft): Promise<string> {
        if (auth.status !== 'authenticated') {
            throw new Error('Для создания игры необходимо войти в аккаунт')
        }

        console.log('Auth status:', auth.status)

        if (auth.status === 'authenticated') {
            console.log(
                'Access token exists:',
                Boolean(auth.session.access_token)
            )
        }

        const created = await createGameRequest(
            draft,
            auth.session.access_token
        )

        try {
            await refreshGameLists()
        } catch {
            setGames(current => [created, ...current])

            // Если обновить выборку не удалось, оставляем её прежней.
        }

        return created.id
    }

    async function updateGame(
        id: string,
        draft: GameDraft
    ): Promise<Game> {
        const updated = await updateGameRequest(id, draft)

        setGames(current =>
            current.map(game => game.id === id ? updated : game)
        )

        try {
            setFilteredGames(await getGames(appliedFilters))
        } catch {
            // При ошибке обновления выборки оставляем прежние результаты.
        }

        return updated
    }
    async function deleteGame(id: string): Promise<void> {
        await deleteGameRequest(id)

        setGames(current =>
            current.filter(game => game.id !== id)
        )

        try {
            setFilteredGames(await getGames(appliedFilters))
        } catch {
            setFilteredGames(current =>
                current.filter(game => game.id !== id)
            )
        }
    }

    async function applyGameFilters(filters: GameFilters): Promise<void> {
        const result = await getGames(filters)

        setFilteredGames(result)
        setAppliedFilters(filters)
    }

    const gate = loading
        ? <p role="status">Загружаем игры…</p>
        : loadError
            ? (
                <div role="alert">
                    <p>{loadError}</p>
                    <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
                        Повторить
                    </button>
                </div>
            )
            : <Outlet />

    return (
        <Routes>
            <Route element={<AppLayout auth={auth} />}>
                <Route index element={<Navigate to="/games" replace />} />
                <Route
                    path="auth"
                    element={auth.status === 'authenticated'
                        ? <Navigate to="/games" replace />
                        : <AuthPage />}
                />
                <Route element={<RequireAuth auth={auth} />}>
                    <Route element={gate}>
                        <Route
                            path="games"
                            element={
                                <GamesPage
                                    games={filteredGames}
                                    appliedFilters={appliedFilters}
                                    onApplyFilters={applyGameFilters}
                                />
                            }
                        />
                        <Route path="games/new" element={<NewGamePage onCreate={createGame} />} />
                        <Route path="games/:id" element={<GameDetailsPage games={games} onDelete={deleteGame} />} />
                        <Route path="games/:id/edit" element={<EditGamePage games={games} onUpdate={updateGame} />} />
                    </Route>
                </Route>
                <Route path="*" element={<NotFoundPage />} />
            </Route>
        </Routes>
    )
}