#!/usr/bin/env python3
"""Genera sopas de letras a partir de content/units/*.json.

Uso:
  python tools/generate_wordsearch.py                  # todas las unidades
  python tools/generate_wordsearch.py e1-a1-01         # una unidad
  python tools/generate_wordsearch.py e1-a1-01 --seed 7 --print

Salida (content/grids/):
  {code}.json  -> cuadricula + posicion de cada palabra (fuente para el libro)
  {code}.txt   -> version de texto para revisar rapido
"""
import argparse
import json
import random
import re
import string
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UNITS_DIR = ROOT / "content" / "units"
GRIDS_DIR = ROOT / "content" / "grids"

# (delta_fila, delta_columna)
DIRECTIONS = {
    "E": (0, 1), "S": (1, 0), "SE": (1, 1), "NE": (-1, 1),
    "W": (0, -1), "N": (-1, 0), "NW": (-1, -1), "SW": (1, -1),
}
DIFFICULTY = {
    "easy": ["E", "S"],                      # solo derecha y abajo
    "medium": ["E", "S", "SE", "NE"],        # + diagonales
    "hard": list(DIRECTIONS),                # + palabras al reves
}
CODE_RE = re.compile(r"^e\d+-(a1|a2|b1|b2)-\d{2}$")
MAX_ATTEMPTS = 500


def normalize(term: str) -> str:
    """'Azúcar' -> 'AZUCAR'. Quita tildes, espacios y guiones."""
    decomposed = unicodedata.normalize("NFD", term)
    no_marks = "".join(c for c in decomposed if not unicodedata.combining(c))
    return "".join(c for c in no_marks.upper() if c.isalpha())


def validate(unit: dict, path: Path) -> None:
    code = unit.get("code")
    if not code or not CODE_RE.match(code):
        sys.exit(f"{path.name}: codigo invalido ({code!r}), formato esperado e1-a1-01")
    if code != path.stem:
        sys.exit(f"{path.name}: el codigo '{code}' no coincide con el nombre del archivo")
    if unit.get("difficulty", "easy") not in DIFFICULTY:
        sys.exit(f"{path.name}: difficulty debe ser {list(DIFFICULTY)}")
    seen = set()
    size = unit.get("grid_size", 12)
    for w in unit.get("words", []):
        n = normalize(w["term"])
        if not n:
            sys.exit(f"{path.name}: palabra vacia o invalida: {w['term']!r}")
        if n in seen:
            sys.exit(f"{path.name}: palabra repetida: {w['term']!r}")
        if len(n) > size:
            sys.exit(f"{path.name}: '{w['term']}' ({len(n)} letras) no cabe en grid_size={size}")
        seen.add(n)
    if not seen:
        sys.exit(f"{path.name}: la unidad no tiene palabras")


def candidate_spots(grid, word, size, directions):
    """Todas las posiciones (fila, col, dir) donde cabe la palabra."""
    n = len(word)
    spots = []
    for d in directions:
        dr, dc = DIRECTIONS[d]
        for r in range(size):
            for c in range(size):
                er, ec = r + dr * (n - 1), c + dc * (n - 1)
                if not (0 <= er < size and 0 <= ec < size):
                    continue
                if all(grid[r + dr * i][c + dc * i] in ("", word[i]) for i in range(n)):
                    spots.append((r, c, d))
    return spots


def build_grid(words, size, directions, seed):
    rng = random.Random(seed)
    order = sorted(range(len(words)), key=lambda i: -len(words[i]["word"]))  # largas primero
    for _ in range(MAX_ATTEMPTS):
        grid = [[""] * size for _ in range(size)]
        placements = {}
        for i in order:
            word = words[i]["word"]
            spots = candidate_spots(grid, word, size, directions)
            if not spots:
                break  # reintenta con otro orden aleatorio de posiciones
            r, c, d = rng.choice(spots)
            dr, dc = DIRECTIONS[d]
            for k, ch in enumerate(word):
                grid[r + dr * k][c + dc * k] = ch
            placements[i] = {"term": words[i]["term"], "word": word,
                             "row": r, "col": c, "direction": d}
        else:
            for r in range(size):
                for c in range(size):
                    if not grid[r][c]:
                        grid[r][c] = rng.choice(string.ascii_uppercase)
            return ["".join(row) for row in grid], [placements[i] for i in range(len(words))]
    raise RuntimeError("No se pudo colocar todas las palabras: aumente grid_size o la dificultad")


def render_text(unit, grid, seed):
    lines = [f"{unit['code']} | {unit['title']} | nivel {unit['level']} | seed {seed}", ""]
    lines += [" ".join(row) for row in grid]
    lines += ["", "Palabras:"]
    lines += [f"  {w['term'].upper():<12} {w['translation']}" for w in unit["words"]]
    return "\n".join(lines) + "\n"


def process(path: Path, seed_override, show: bool) -> None:
    unit = json.loads(path.read_text(encoding="utf-8"))
    validate(unit, path)
    seed = seed_override if seed_override is not None else unit.get("seed")
    if seed is None:
        seed = random.SystemRandom().randrange(1, 10**6)
        print(f"  aviso: {unit['code']} no tiene 'seed'; se uso {seed}. Copielo al JSON para fijarla.")

    size = unit.get("grid_size", 12)
    directions = DIFFICULTY[unit.get("difficulty", "easy")]
    words = [{**w, "word": normalize(w["term"])} for w in unit["words"]]
    grid, placements = build_grid(words, size, directions, seed)

    out = {
        "code": unit["code"], "size": size, "seed": seed,
        "difficulty": unit.get("difficulty", "easy"),
        "grid": grid, "placements": placements,
    }
    GRIDS_DIR.mkdir(parents=True, exist_ok=True)
    (GRIDS_DIR / f"{unit['code']}.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    text = render_text(unit, grid, seed)
    (GRIDS_DIR / f"{unit['code']}.txt").write_text(text, encoding="utf-8")
    print(f"ok  {unit['code']}  ({len(words)} palabras, {size}x{size}, seed {seed})")
    if show:
        print("\n" + text)


def main():
    ap = argparse.ArgumentParser(description="Generador de sopas de letras")
    ap.add_argument("codes", nargs="*", help="codigos de unidad (vacio = todas)")
    ap.add_argument("--seed", type=int, help="sobrescribe la semilla del JSON (para probar)")
    ap.add_argument("--print", action="store_true", dest="show", help="imprime la cuadricula")
    args = ap.parse_args()

    paths = ([UNITS_DIR / f"{c}.json" for c in args.codes] if args.codes
             else sorted(UNITS_DIR.glob("*.json")))
    for p in paths:
        if not p.exists():
            sys.exit(f"No existe {p}")
        process(p, args.seed, args.show)


if __name__ == "__main__":
    main()
