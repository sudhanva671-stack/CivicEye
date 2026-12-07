import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

console.log('CivicEye Supabase check:', {
  urlLoaded: Boolean(supabaseUrl),
  keyLoaded: Boolean(supabaseKey),
})

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Supabase environment variables are missing. Check the .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseKey)
