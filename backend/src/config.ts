import 'dotenv/config'

const requiredVariables = [
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
    'FRONTEND_ORIGIN',
] as const

const missingVariables = requiredVariables.filter(
    (name) => !process.env[name]
)

if (missingVariables.length > 0) {
    throw new Error(
        `Missing required environment variables: ${missingVariables.join(', ')}`
    )
}

const supabaseUrl = process.env.SUPABASE_URL!

try {
    new URL(supabaseUrl)
} catch {
    throw new Error('SUPABASE_URL must be a valid URL')
}

const rawPort = process.env.PORT ?? '3000'
const port = Number(rawPort)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid positive integer')
}

export const config = {
    supabaseUrl,
    supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY!,
    frontendOrigin: process.env.FRONTEND_ORIGIN!,
    port,
    host: process.env.HOST ?? '0.0.0.0',
}