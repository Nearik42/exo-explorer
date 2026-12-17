# Deployment

exo-explorer.com runs as a plain Node.js server (`next start`) behind an nginx reverse
proxy that terminates TLS. There is no serverless or edge deployment.

## Requirements

- Node.js 24. `better-sqlite3` is a native module: install dependencies with the same Node
  version that runs the server, or the alien database fails to load.
- A writable `data/` directory for the SQLite database and generated alien images.
- Environment variables as listed in `.env.example`. Planet browsing needs none; alien
  generation needs `FAL_KEY` and optionally `OPENAI_API_KEY`. In production the values are
  injected from a secrets manager at process start, not read from a file in the checkout.

## Build and run

```bash
npm ci
npm run build
npm start -- --hostname 127.0.0.1 --port <port>
```

Run it under a process supervisor (for example a systemd unit with `Restart=always`) and
point the reverse proxy at the chosen local port.

## Updating

`next start` serves the build in `.next/` that existed when it started. Running
`next build` in the directory the live server uses replaces that build underneath the
running process and causes errors such as "Failed to find Server Action" until the next
restart. Build in a separate checkout or release directory, then switch over and restart
the service in one step.

`next.config.ts` limits the build to one worker (`experimental.cpus = 1`), which keeps
peak memory under 2 GB. If the type check runs as a separate step before the build, set
`NEXT_DEPLOY_TYPECHECKED=1` to skip the duplicate check inside `next build`.
