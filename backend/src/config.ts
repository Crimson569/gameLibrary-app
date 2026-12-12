import 'dotenv/config'

const requiredVariables = [
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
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

export const config = {
    supabaseUrl,
    supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY!,
    frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
    port: Number(process.env.PORT ?? 3000),
}