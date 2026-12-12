
import type { Request, Response, NextFunction } from 'express'
import { supabase } from '../supabase.js'
import { HttpError } from '../parser.js'

export async function requireUser(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    const header = req.headers.authorization

    const match = typeof header === 'string'
        ? header.match(/^Bearer\s+(.+)$/i)
        : null

    const token = match?.[1]?.trim()

    if (!token) {
        return next(
            new HttpError(401, 'UNAUTHORIZED', 'Требуется вход')
        )
    }

    try {
        const { data, error } = await supabase.auth.getUser(token)

        if (error || !data.user) {
            return next(
                new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна')
            )
        }

        res.locals.auth = {
            token,
            userId: data.user.id,
        }

        next()
    } catch (error) {
        next(error)
    }
}
