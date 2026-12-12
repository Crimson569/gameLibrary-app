import { createClient } from '@supabase/supabase-js'
import { config } from './config.js'

export function createUserClient(token: string) {
    return createClient(
        config.supabaseUrl,
        config.supabasePublishableKey,
        {
            accessToken: async () => token,
            auth: {
                autoRefreshToken: false,
                persistSession: false,
                detectSessionInUrl: false,
            },
        }
    )
}
