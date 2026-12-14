# NanoBanana Pro Studio

Gemini image generation UI. React + Vite front end, Express (`server.ts`) proxy for the
Gemini API — the API key lives only on the server, never in the browser.

## Run locally

```sh
npm install
export GEMINI_API_KEY=...          # required
export ALLOWED_HOSTS=localhost     # optional, comma separated extra hosts
npm run dev                        # tsx server.ts → http://localhost:3000
```

`NODE_ENV=production` serves the built `dist/` instead of the Vite dev middleware
(`npm run build` first). Without it, everything runs through Vite in middleware mode.

## Deploy

```sh
git pull
docker build -t <image>:<tag> .
docker run -d --name <container> --restart unless-stopped \
  -p 3000:3000 \
  -e GEMINI_API_KEY="$GEMINI_API_KEY" \
  -e ALLOWED_HOSTS="your.host.example" \
  <image>:<tag>
```

- Any hostname the app is published under (reverse proxy, tunnel, mesh VPN) must be listed
  in `ALLOWED_HOSTS`, otherwise Vite answers `403 Blocked request`.
- `.env*`, `node_modules` and zips are excluded from the image by `.dockerignore`; keep it
  that way so the key is never baked into a layer.
