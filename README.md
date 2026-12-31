# Pepper Place: Dog Photo Timeline

A chronological gallery of Pepper the dog's photos and videos. The React frontend is served by nginx, which serves the generated photo folder directly. A Python script converts source photos into that plain folder; no object store or upload client is involved.

## How It Fits Together

- `python_stuff/build_photos.py` reads original media, extracts the date, converts HEIC, creates WebP sizes and thumbnails, and writes the result to a folder.
- The folder contains `manifest.json`, `metadata.json`, `media/YYYY/MM/...` and `thumbnails/YYYY/MM/...`.
- The frontend reads `photos/manifest.json` and all media from its own origin, using `import.meta.env.BASE_URL`.
- nginx serves the folder mounted read-only at `/srv/photos` under `/photos/`.
- Publishing is a folder sync, down before building and up after it.

## Build and Publish Photos

Run from the repo root:

```sh
rsync -a <server>:<folder>/ photos/   # start from what is published: the manifest lists what is in photos/
cd python_stuff
uv run python build_photos.py --dir ../dog_images --out ../photos
cd ..
rsync -a photos/ <server>:<folder>/
```

`--dir` defaults to `../dog_images` and `--out` defaults to `../photos`. Existing outputs are skipped, so a rerun only processes new files. `--manifest-only` regenerates the manifest from the folder, and `--dedupe` removes similar images from the input set.

Video handling needs `ffmpeg` and `ffprobe`. HEIC conversion uses `sips` or `exiftool` as implemented in `utils.py`.

`dedupe_photos.py` works on a local folder of original images and writes unique images plus an HTML report to a separate output folder.

## Frontend

```sh
cd frontend
bun install
bun run dev
```

During development, Vite serves the local `../photos` folder at `/photos/`, so run `build_photos.py` first or point the output at the repo's `photos/` folder. `bun run build` runs TypeScript checks, the Vite build and the sitemap script. `bun run typecheck` runs TypeScript only.

### Base Path and Reverse Proxy

`PUBLIC_URL` sets the Vite `base`:

- Deployment behind a proxy that serves the app at `/pepper`: build with `PUBLIC_URL=/pepper` (the Dockerfile and compose file default to this). The app generates asset and photo URLs under `/pepper/`, for example `/pepper/photos/manifest.json`. The proxy strips `/pepper` before forwarding, so nginx receives `/photos/manifest.json` and serves `/srv/photos/manifest.json`.
- Root deployment: build with `PUBLIC_URL=""` (or unset). The base is `/`, and both the browser and nginx use `/photos/...`.

nginx always uses the post-strip path `/photos/`, never `/pepper/photos/`. That is what makes the stripped-prefix deployment and the root deployment use the same server config.

nginx sends `Cache-Control: public, max-age=31536000, immutable` for `/photos/media/` and `/photos/thumbnails/`, and `Cache-Control: no-cache` for `/photos/manifest.json` so it revalidates with its ETag. WebP files are served as `image/webp`. Missing files under `/photos/` return 404 instead of the single-page app's `index.html`.

The Docker compose service mounts `./photos` at `/srv/photos` read-only. The site's canonical URLs, Open Graph tags and analytics tags in `frontend/index.html` stay pointed at `https://drose.io/pepper/`.

## Tests

```sh
cd python_stuff
uv run python -m unittest discover -s tests -v

cd ../frontend
bun run typecheck
bunx playwright test
```

The Playwright test intercepts same-origin `/photos/` requests and does not contact an external host.

## Notes

- `manifest.json` is the source of truth for the gallery. If photos are missing or wrong in the UI, regenerate it with `build_photos.py`.
- Video playback issues usually relate to browser format support. The frontend plays MP4 and WebM sources and falls back to a poster thumbnail.
- Thumbnail and video optimization settings live near the top of `build_photos.py` and in `utils.py`.
