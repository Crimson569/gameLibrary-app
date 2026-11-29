import type { Game } from '../types/game'

export type GameFilters = {
    query: string
    status: Game['status'] | 'all'
    genreId: string | 'all'
}

export const emptyGameFilters: GameFilters = {
    query: '',
    status: 'all',
    genreId: 'all',
}