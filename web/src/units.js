// Lee las unidades directamente de content/units (misma fuente que el libro y la BD).
const files = import.meta.glob('../../content/units/*.json', { eager: true });

export const units = Object.values(files)
  .map((m) => m.default ?? m)
  .sort((a, b) => a.code.localeCompare(b.code));

export const getUnit = (code) => units.find((u) => u.code === code);

// Numeracion del libro: el nivel es el capitulo (A1=1, A2=2, B1=3, B2=4) y el
// ultimo segmento del codigo es la sopa dentro del capitulo. e1-a1-02 -> "1.2".
const LEVELS = ['A1', 'A2', 'B1', 'B2'];
export const chapterOf = (level) => LEVELS.indexOf(level) + 1;
export const numberOf = (u) => `${chapterOf(u.level)}.${parseInt(u.code.split('-').pop(), 10)}`;

// Desbloqueo en orden dentro de cada edicion: una sopa se abre cuando ya se abrio la anterior.
const inEdition = (u) => units.filter((x) => x.edition === u.edition);
export function isUnlocked(unit, opened) {
  const list = inEdition(unit);
  const i = list.findIndex((x) => x.code === unit.code);
  return i <= 0 || opened.includes(list[i - 1].code);
}
// Primera sopa de la edicion que aun no se ha abierto (siempre esta desbloqueada).
export const firstPending = (unit, opened) => inEdition(unit).find((x) => !opened.includes(x.code));
