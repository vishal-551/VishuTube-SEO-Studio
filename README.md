# Your SEO

An AI-ready YouTube creator workspace for planning and organizing video metadata. The web interface includes a responsive dashboard, SEO workflows, keyword ideation, title and description drafting, tags and hashtags, channel audit and growth recommendations, channel planning, local saved work, and workspace settings.

## Current build status

### Available in the frontend
- Responsive creator dashboard and navigation
- SEO Studio workflow with content format, optimization style and multi-language output controls
- Keyword Lab
- Title Generator
- Description Builder
- Tags & Hashtags
- Channel Audit interface
- Public competitor channel comparison (2–3 channels, recent public uploads and optional AI insights)
- Channel Planner
- Saved Work and History
- Email/password account registration and sign-in UI
- Account deletion and per-asset delete controls
- Account-isolated cloud saved assets when MongoDB and backend are configured
- Setup wizard and backend URL configuration
- JSON export and copy actions
- Demo Mode for exploring the UI without API keys or a database

**Demo Mode uses clearly labelled sample/local preview output. It is not live AI generation, real keyword volume, or live YouTube analytics.** Live AI and YouTube metadata features require the backend and provider credentials to be configured.

### Backend
- Express API service
- MongoDB/Mongoose user model
- JWT and bcrypt authentication routes
- Per-account saved asset storage with owner-scoped read/delete operations and rate-limited auth endpoints
- OpenAI-compatible generation endpoints
- YouTube Data API public channel audit and video metadata endpoints
- The API service can boot without credentials so the frontend can be deployed first. Database-backed accounts and live API operations remain unavailable until configured.

## Stack

- Frontend: React 18, Vite, Lucide
- Backend: Node.js, Express
- Database: MongoDB Atlas / Mongoose (account storage implemented; requires configuration)
- AI: OpenAI-compatible API (server endpoint implemented; requires provider key)
- Hosting: Render Blueprint configuration
- Desktop: Electron with Windows installer and portable build configuration

## Run locally — frontend first

Requirements: Node.js 20+ and npm.

```bash
cd client
npm install
npm run dev
```

Open the local Vite URL shown in the terminal. The interface runs in Demo Mode without API keys.

## Run the API locally

```bash
cd server
npm install
```

Create a `.env` file in the server directory when you are ready to configure the API. Use the root `.env.example` as a reference. Do not commit real credentials.

The server can start without MongoDB or JWT configuration for deployment readiness, but authentication and database features will not work until those values are supplied.

## Installable web app

The frontend includes a web app manifest, an app icon and a service worker for the cached application shell. After the site is deployed over HTTPS, supported browsers can offer an **Install app** or **Add to Home Screen** option. The UI and cached shell can reopen offline after a successful first load; live AI/API calls still require an internet connection and a configured backend.

## Desktop shell

Build the web frontend and open the Electron shell:

```bash
npm install
npm run desktop
```

This launches the built local web interface in an Electron window. To create Windows NSIS installer and portable EXE files locally, run `npm run package:win`. A GitHub Actions workflow is also configured to build Windows artifacts manually or when a `v*` version tag is pushed. Signing and notarization are not configured yet.

## Render deployment

The repository includes `render.yaml` for:
- `your-seo-web`: static React/Vite frontend
- `your-seo-api`: Node/Express API

The frontend can be used in Demo Mode with no API URL. The API endpoint is injected automatically by the Render Blueprint. Users never configure an API URL in the website. Render services deploy on each commit after the Blueprint has been provisioned.

The backend needs these environment variables for full functionality:
- `MONGODB_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: random secret of at least 32 characters
- `AI_API_KEY`: provider API key, stored server-side only
- `AI_BASE_URL`: optional OpenAI-compatible base URL
- `AI_MODEL`: model identifier
- `YOUTUBE_API_KEY`: optional YouTube Data API v3 key
- `CLIENT_ORIGIN`: deployed frontend origin

Never put provider secrets in Vite variables or browser storage. Only the non-secret backend URL is stored in the browser.

## Account and workspace behavior

- Without a configured backend URL and MongoDB connection, the app remains in local Demo Mode.
- With the backend configured, users can register/sign in, use live AI/YouTube endpoints and save assets to their own account workspace. Live SEO routes and saved records are scoped to authenticated accounts.
- Browser-local history is not yet cloud-synced. Email verification, password reset, OAuth sign-in and account deletion are not implemented.
- Do not deploy account features until you have configured MongoDB Atlas, a strong JWT secret, HTTPS and the allowed frontend origin.

## Build verification

A GitHub Actions workflow is configured to install dependencies, check backend JavaScript syntax and build the frontend. A separate Windows workflow packages NSIS and portable EXE artifacts. CI build and GitHub Pages deployment were verified successfully on December 25, 2026. Live provider integration still requires deployment credentials.

## Important limitations

- Keyword ideas are brainstormed suggestions, not measured search volume or difficulty.
- Public YouTube Data API metadata does not expose private impressions, CTR or audience retention.
- AI suggestions do not guarantee views, ranking or virality.
- Email verification, password reset, billing, YouTube OAuth/private analytics, moderation and production security review are not yet implemented.
- Saved assets and history in Demo Mode are stored in the current browser only. They are not synced between devices. Export JSON files for backup. Signed-in saved assets are stored per account when the backend and database are configured.

## Project layout

```
client/       React + Vite web app
server/       Express API
electron/     Desktop shell scaffold
render.yaml   Render service configuration
.env.example  Backend environment variable reference
LICENSE       MIT license
SECURITY.md   Security reporting guidance
PRIVACY.md    Current data handling notice
```

## License

Released under the MIT License. See `LICENSE`.
