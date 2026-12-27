import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

export type ConfiguracionSupabase = {
  url: string
  publishableKey: string
}

type VariablesEntornoSupabase = {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

export function leerConfiguracionSupabase(
  env: VariablesEntornoSupabase,
): ConfiguracionSupabase | null {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

  if (url === '' || publishableKey === '') {
    return null
  }

  return { url, publishableKey }
}

const configuracion = leerConfiguracionSupabase({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
})

export const supabaseConfigurado = configuracion !== null

export const supabase: SupabaseClient | null = configuracion
  ? createClient(configuracion.url, configuracion.publishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null
