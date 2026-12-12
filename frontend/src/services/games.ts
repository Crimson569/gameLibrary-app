import type { Game } from "../types/game"
import type { GameDraft } from "../types/game"
import { supabase } from "../lib/supabase"
import type { GameFilters } from "./gameFilters"
import { apiFetch } from "./api"

type GameRow = {
    id: string
    title: string
    description: string
    status: Game['status']
    genre_id: string
    created_at: string
    genres: { id: string; name: string } | null
}

const gameColumns = `
    id,
    owner_id,
    genre_id,
    title,
    description,
    status,
    created_at,
    genres!games_genre_id_fkey(id, name)
`

function fromRow(row: GameRow): Game {
    if (!row.genres) {
        throw new Error(`Не удалось получить жанр игры ${row.id}`)
    }

    return {
        id: row.id,
        title: row.title,
        description: row.description,
        status: row.status,
        genreId: row.genre_id,
        genre: row.genres.name,
    }
}

function toWrite(draft: GameDraft) {
    return {
        title: draft.title.trim(),
        description: draft.description.trim(),
        status: draft.status,
        genre_id: draft.genreId,
    }
}

export async function getGames(filters: GameFilters): Promise<Game[]> {
    let request = supabase
        .from('games')
        .select(gameColumns)
        .order('created_at', { ascending: false })

    const query = filters.query.trim()

    if (query) {
        request = request.ilike('title', `%${query}%`)
    }

    if (filters.status !== 'all') {
        request = request.eq('status', filters.status)
    }

    if (filters.genreId !== 'all') {
        request = request.eq('genre_id', filters.genreId)
    }

    const { data, error } = await request
        .overrideTypes<GameRow[], { merge: false }>()

    if (error) {
        throw new Error(`Не удалось загрузить игры: ${error.message}`)
    }

    return data.map(fromRow)
}


export async function createGame(
    draft: GameDraft,
    accessToken: string
): Promise<Game> {
    const data = await apiFetch<GameRow>(
        '/api/games',
        accessToken,
        {
            method: 'POST',
            body: JSON.stringify({
                title: draft.title.trim(),
                description: draft.description.trim(),
                status: draft.status,
                genreId: draft.genreId,
            }),
        }
    )

    return fromRow(data)
}


export async function updateGame(
    id: string,
    draft: GameDraft
): Promise<Game> {
    const { data, error } = await supabase
        .from('games')
        .update(toWrite(draft))
        .eq('id', id)
        .select(gameColumns)
        .single()
        .overrideTypes<GameRow, { merge: false }>()

    if (error) {
        throw new Error(`Не удалось изменить игру: ${error.message}`)
    }

    return fromRow(data)
}

export async function deleteGame(id: string): Promise<void> {
    const { error } = await supabase
        .from('games')
        .delete()
        .eq('id', id)

    if (error) {
        throw new Error(`Не удалось удалить игру: ${error.message}`)
    }
}