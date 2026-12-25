# VishuTube SEO Studio

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fvishal-551%2FVishuTube-SEO-Studio)

AI-assisted YouTube creator workspace. Public beta source repository.

## Included modules
- AI SEO package: title options, descriptions, tags, hashtags, keyword ideas, thumbnail concepts and publishing checklist.
- Keyword research: brainstormed primary, long-tail and search-intent ideas (not measured volume/difficulty).
- Video analyzer: public video metadata and counters through YouTube Data API v3.
- Topic/positioning idea generator for creator planning.
- JWT + bcrypt registration/login endpoints backed by MongoDB.
- Responsive React/Vite web UI and Electron desktop shell.

## Requirements
Node.js 20+, npm. MongoDB is needed for accounts. AI generation needs an OpenAI-compatible API key. Video analysis needs a YouTube Data API v3 key.

## Run locally
```bash
npm install
cp .env.example server/.env
# edit server/.env and set a strong JWT_SECRET plus API keys
npm run dev
```
Open http://localhost:5173. API health endpoint: http://localhost:4000/api/health.

Build web client: `npm run build`. Start API: `npm start`. Set `VITE_API_URL` at build time for a deployed API. For desktop development, run the web dev server and then `npm run desktop` in another terminal.

## Security
Keep credentials only in `server/.env`. Never commit API keys or JWT secrets. Configure a restrictive CLIENT_ORIGIN and HTTPS before public deployment.

## Not yet production complete
Email verification, password reset, YouTube OAuth/private channel analytics, billing, admin moderation, real image-file thumbnail scoring, automated competitor crawling, deployment, monitoring and security review are not implemented. Electron packaging/signing is not configured. The YouTube Data API public endpoint does not provide private impressions, CTR or audience retention. AI suggestions are not guarantees of ranking or views.
