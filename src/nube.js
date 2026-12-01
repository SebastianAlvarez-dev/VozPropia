import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key ? createClient(url, key) : null;

export async function guardarPreferencia(owner, field, value) {
  try {
    const { data, error } = await supabase.from('vp_preferences').update({ [field]: value }).eq('owner_id', owner).select('owner_id').maybeSingle();
    return !error && !!data;
  } catch { return false; }
}
