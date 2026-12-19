// Modo invitado: el progreso vive en el navegador hasta que exista cuenta.
// Los codigos de logro coinciden con la tabla `achievements` de db/schema.sql.
const KEY = 'sopavocab:progress:v1';

export const ACHIEVEMENTS = [
  { code: 'first_unit', title: 'Primera sopa completada', metric: 'units', threshold: 1 },
  { code: 'three_units', title: '3 sopas completadas', metric: 'units', threshold: 3 },
  { code: 'words_50', title: '50 palabras añadidas', metric: 'words', threshold: 50 },
  { code: 'words_100', title: '100 palabras añadidas', metric: 'words', threshold: 100 },
];

export function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function saveUnit(code, words) {
  const progress = loadProgress();
  progress[code] = { words, savedAt: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* almacenamiento bloqueado: la app sigue funcionando sin guardar */
  }
}

export function getStats() {
  const entries = Object.values(loadProgress());
  return { units: entries.length, words: entries.reduce((n, e) => n + e.words.length, 0) };
}

export const getAchievements = (stats) =>
  ACHIEVEMENTS.map((a) => ({ ...a, unlocked: stats[a.metric] >= a.threshold }));

// Sopas "abiertas" (se visito su enlace). Es lo que desbloquea la siguiente.
const OPENED_KEY = 'sopavocab:opened:v1';

export function loadOpened() {
  try {
    return JSON.parse(localStorage.getItem(OPENED_KEY)) || [];
  } catch {
    return [];
  }
}

export function markOpened(code) {
  const opened = loadOpened();
  if (opened.includes(code)) return;
  try {
    localStorage.setItem(OPENED_KEY, JSON.stringify([...opened, code]));
  } catch {
    /* almacenamiento bloqueado */
  }
}

export function replaceLocal(progress, opened) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
    localStorage.setItem(OPENED_KEY, JSON.stringify(opened));
  } catch {
    /* almacenamiento bloqueado */
  }
}
