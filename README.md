# LOST ISLAND — Phase 3: Inventory & Resource System

A 2D top-down tropical survival adventure prototype built with Phaser 3, JavaScript, HTML, and CSS.

## Play online
Live on GitHub Pages: **https://sunshineparate.github.io/LOST-ISLAND/** · Render setup below.

## What's included in Phase 3
- Persistent inventory — wood, stone, and berries are saved in your browser and restored when you return.
- **TOTAL** counter in the top bar.
- Resources regrow after 14–24 seconds, so the island never runs dry.
- Character bonuses now actually work:
  - **Maya (Explorer)** — moves 8% faster.
  - **Kai (Builder)** — gathers 2× wood and stone.
  - **Rin (Hunter)** — gathers 2× berries and spots them from farther away.
  - **Noah (Medic)** — gathers 50% more of everything.
- Floating "+1 🪵" pickup text and a short collect cooldown (no more held-E resource vacuum).
- Reset inventory button.
- Fixed message spam — status messages stay readable.
- Docker + nginx setup ready for Render deployment.

## Run locally
1. Open this folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run `npm install` (internet required for first install).
4. Run `npm run start`.
5. Open the local URL shown in the terminal, usually `http://localhost:5173`.

## Controls
- WASD or arrow keys: move
- E: collect the nearest resource
- Use the character selector above the game and click **Apply character** to change survivor.

## Play online — GitHub Pages
The game is live at **https://sunshineparate.github.io/LOST-ISLAND/**

To redeploy after changes: `npm run build`, then push the contents of `dist/` to the `gh-pages` branch.

## Deployment on Render
The repo also includes a `Dockerfile` that builds the Vite app and serves it with nginx on the port Render provides (`$PORT`).

1. Push this repository to GitHub.
2. On [render.com](https://render.com), create a **Web Service** and connect the repo (`sunshineparate/LOST-ISLAND`).
3. Render auto-detects the Dockerfile — leave the runtime as **Docker**, pick an instance type (Free works), and deploy.
4. Your game will be live at `https://<your-service>.onrender.com`.

Note: The included `nginx.conf` listens on `$PORT`, which Render injects automatically.

## Important current limitations
- Still a local single-player prototype (no accounts or multiplayer yet).
- Inventory and character choices are stored only in this browser on this device.
- Supabase and online multiplayer are planned for later phases.

## Next
Phase 4: Crafting & Building.
