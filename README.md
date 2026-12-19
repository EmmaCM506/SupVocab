# sopa-vocab

Libro de sopas de letras para aprender vocabulario + app web que registra las palabras aprendidas (se accede escaneando un QR impreso en cada pagina).

## Estructura

| Carpeta | Contenido |
|---|---|
| `content/units/` | **Fuente de verdad.** Un JSON por sopa de letras. Se edita a mano. |
| `content/grids/` | Generado: cuadricula + posicion de cada palabra. Se commitea porque es lo que se imprime. |
| `tools/` | Scripts: generador de sopas y exportador de seed SQL. |
| `db/schema.sql` | Esquema PostgreSQL/Supabase (tablas, vistas, RLS). |
| `db/seeds/` | Generado: `seed_units.sql` con las unidades. |
| `web/` | Frontend (pendiente). |

## Flujo de trabajo

```bash
# 1. Editar o crear content/units/e1-a1-04.json
# 2. Generar la sopa (la semilla del JSON la hace reproducible)
python tools/generate_wordsearch.py e1-a1-04 --print
# 3. Exportar las palabras para la base de datos
python tools/export_seed_sql.py
# 4. En Supabase: ejecutar db/schema.sql (una vez) y luego db/seeds/seed_units.sql
```

Solo requiere Python 3.8+, sin dependencias externas.

## Formato de una unidad

| Campo | Descripcion |
|---|---|
| `code` | `e{edicion}-{nivel}-{nn}`, igual al nombre del archivo y a la URL `/u/{code}` |
| `edition`, `level`, `theme`, `title` | Metadatos (`level`: A1, A2, B1, B2) |
| `language_target` / `language_base` | Idioma que se aprende / idioma de la traduccion |
| `grid_size` | Lado de la cuadricula (12 funciona bien para 10-15 palabras) |
| `difficulty` | `easy` (→ ↓), `medium` (+ diagonales), `hard` (+ al reves) |
| `seed` | Entero. Misma semilla + mismo JSON = misma sopa |
| `words[]` | `term`, `translation`, `example` (opcional) |

Las tildes y espacios se quitan al colocar la palabra en la cuadricula (`azúcar` → `AZUCAR`).

## Supabase

1. SQL Editor: ejecutar `db/schema.sql` y luego `db/seeds/seed_units.sql`.
2. Authentication > Sign In / Providers > Email: desactivar *Confirm email* mientras se prueba.
3. `cp web/.env.example web/.env.local` y completar URL + publishable key.
4. `cd web && npm install && npm run dev`.
