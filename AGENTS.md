# Pepper Place

Photo timeline for Pepper. `frontend/` is a Vite + React app served by nginx; `python_stuff/` builds a plain photo folder.

- Photos are a folder, not an object store. `python_stuff/build_photos.py` builds `media/`, `thumbnails/`, `manifest.json` and `metadata.json` into `--out` (default `../photos`). To add photos: rsync the published folder down, build, rsync it back up without `--delete` (README).
- nginx serves `/srv/photos` at `/photos/`. The deployment proxy strips `/pepper`; `PUBLIC_URL` sets the Vite base and the app builds photo URLs from `import.meta.env.BASE_URL`. Keep nginx paths at `/photos/`.
- `bun run dev` serves the local `../photos` folder at `/photos/` through a small Vite middleware.
- Use `bun` for JS and `uv` for Python. Tests: `cd python_stuff && uv run python -m unittest discover -s tests -v`, and `cd frontend && bun run typecheck && bunx playwright test`.
- No em dashes in docs or copy. No external host in tests.
