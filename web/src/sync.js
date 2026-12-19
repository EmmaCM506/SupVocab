import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { loadProgress, loadOpened, replaceLocal } from './storage.js';

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function useSession() {
  const [session, setSession] = useState(supabase ? undefined : null); // undefined = cargando
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

async function wordIds(unitCode) {
  const { data, error } = await supabase.from('words').select('id, term').eq('unit_code', unitCode);
  if (error) throw error;
  return Object.fromEntries(data.map((w) => [w.term, w.id]));
}

export async function pushUnit(code, terms) {
  if (!(await getSession())) return;
  const ids = await wordIds(code);
  const { error } = await supabase.rpc('confirm_unit', {
    p_unit: code,
    p_word_ids: terms.map((t) => ids[t]).filter(Boolean),
  });
  if (error) throw error;
}

export async function pushOpened(code) {
  if (!(await getSession())) return;
  const { error } = await supabase.rpc('open_unit', { p_unit: code });
  if (error) throw error;
}

// Sube lo local (gana en caso de conflicto) y baja lo que solo existe en la cuenta.
export async function syncAll() {
  const progress = loadProgress();
  const opened = loadOpened();
  for (const [code, entry] of Object.entries(progress)) await pushUnit(code, entry.words);
  for (const code of opened) await pushOpened(code);

  const [units, words] = await Promise.all([
    supabase.from('user_units').select('unit_code'),
    supabase.from('user_words').select('words(unit_code, term)'),
  ]);
  if (units.error || words.error) throw units.error || words.error;

  const merged = { ...progress };
  for (const row of words.data) {
    const { unit_code, term } = row.words;
    if (progress[unit_code]) continue;
    (merged[unit_code] ??= { words: [], savedAt: new Date().toISOString() }).words.push(term);
  }
  replaceLocal(merged, [...new Set([...opened, ...units.data.map((r) => r.unit_code)])]);
  try { sessionStorage.setItem('sv:synced', '1'); } catch { /* ignorar */ }
}

// Sincroniza una vez por visita si ya hay sesion (cubre dispositivos nuevos y guardados fallidos).
export async function syncOnce() {
  try {
    if (!supabase || sessionStorage.getItem('sv:synced') || !(await getSession())) return;
    await syncAll();
  } catch (e) {
    console.error(e);
  }
}
