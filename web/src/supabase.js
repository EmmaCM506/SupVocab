import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Sin variables de entorno la app sigue funcionando en modo invitado.
export const supabase = url && key ? createClient(url, key) : null;
