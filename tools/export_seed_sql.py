#!/usr/bin/env python3
"""Convierte content/units/*.json en db/seeds/seed_units.sql (upserts idempotentes).

Uso: python tools/export_seed_sql.py
Se puede ejecutar las veces que quiera: actualiza lo existente sin duplicar.
Nota: si borra una palabra del JSON, hay que borrarla a mano en la BD.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UNITS_DIR = ROOT / "content" / "units"
OUT = ROOT / "db" / "seeds" / "seed_units.sql"


def q(value):
    if value is None:
        return "null"
    return "'" + str(value).replace("'", "''") + "'"


def main():
    lines = ["-- GENERADO por tools/export_seed_sql.py. No editar a mano.", "begin;", ""]
    for path in sorted(UNITS_DIR.glob("*.json")):
        u = json.loads(path.read_text(encoding="utf-8"))
        lines.append(
            "insert into units (code, edition, level, theme, title) values "
            f"({q(u['code'])}, {u['edition']}, {q(u['level'])}, {q(u['theme'])}, {q(u.get('title'))}) "
            "on conflict (code) do update set edition = excluded.edition, "
            "level = excluded.level, theme = excluded.theme, title = excluded.title;"
        )
        rows = [
            f"({q(u['code'])}, {q(w['term'])}, {q(w['translation'])}, {q(w.get('example'))}, {pos})"
            for pos, w in enumerate(u["words"], start=1)
        ]
        lines.append("insert into words (unit_code, term, translation, example, position) values")
        lines.append(",\n".join(rows))
        lines.append("on conflict (unit_code, term) do update set translation = excluded.translation, "
                     "example = excluded.example, position = excluded.position;")
        lines.append("")
    lines.append("commit;")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"ok  {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
