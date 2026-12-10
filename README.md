# Nope

A dislike button with a shared counter under LinkedIn posts.

- `extension/` — the Chrome extension (Manifest V3). `page.js` runs in the page and finds each post's ID; `content.js` adds the 👎 button; `background.js` talks to the server.
- `server/` — the API at https://nope.crewcut.space (Fastify + PostgreSQL), plus the home and privacy pages.

## Privacy

The server keeps only the post ID and a hash of a random install ID for each dislike. See [the privacy policy](https://nope.crewcut.space/privacy).

## Development

```sh
npm install
DB_HOST=localhost DB_USER=nope DB_PASSWORD=nope DB_NAME=nope NOPE_SALT=dev npm run dev
```

Load the extension: `chrome://extensions` → Developer mode → Load unpacked → `extension/`.
To point it at a local server, change `API` in `extension/background.js` and `host_permissions` in `extension/manifest.json`.

Environment: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `NOPE_SALT` (secret, never change it: the hashes depend on it), `PORT` (default 3000).
