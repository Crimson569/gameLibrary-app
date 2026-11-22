import type { Game } from "../types/game"

export type GameFilters = {
    query: string
    status: 'all' | Game['status']
    genreId: 'all' | string
}

export const emptyGameFilters: GameFilters = {
    query: '',
    status: 'all',
    genreId: 'all',
}