# Deployment checklist

## Render blueprint

The Blueprint injects the API host into the frontend build and enables deploy-on-commit for both services. Users do not enter API URLs or provider keys in the website.
1. Push this repository to GitHub (already connected).
2. In Render, choose **New > Blueprint** and select this repository. Review the services in render.yaml.
3. Create a MongoDB database (MongoDB Atlas or another managed MongoDB) and set MONGODB_URI on the API service.
4. Set AI_API_KEY, optional AI_BASE_URL, and YOUTUBE_API_KEY in the API service environment.
5. Set CLIENT_ORIGIN to the exact deployed frontend origin, e.g. https://your-site.onrender.com.
6. Set VITE_API_URL on the static frontend to https://your-api.onrender.com/api, then redeploy the frontend.
7. Confirm the API /api/health response reports database connected and test registration, sign-in, SEO generation and channel audit.

## Secrets
Never place provider keys in VITE_* variables. Vite variables are public in the browser bundle. Only VITE_API_URL belongs in the frontend.

## Before public launch
- Configure a custom domain and HTTPS.
- Add email verification and password recovery provider.
- Configure billing provider and webhook verification if paid plans are enabled.
- Implement YouTube OAuth and request only necessary scopes before private analytics.
- Add abuse monitoring, backups, alerting, privacy policy, terms and deletion workflow.
- Review rate limits, CORS allowlist, API quotas and AI spending limits.
- Build and sign the Electron installers for supported operating systems.


## Exact service configuration
The checked-in Blueprint defines two services:
- API web service: repository root directory `server`, build `npm install`, start `npm start`, health check `/api/health`.
- Frontend static site: root directory `client`, build `npm install && npm run build`, publish directory `dist`.

When creating the Blueprint, Render asks for the values marked `sync: false`. Enter secrets only in Render's dashboard:
- API service: `MONGODB_URI`, `AI_API_KEY`, `AI_BASE_URL` (leave blank if using the standard OpenAI endpoint), `YOUTUBE_API_KEY`, `CLIENT_ORIGIN`.
- Frontend service: `VITE_API_URL` set to the deployed API URL ending in `/api`.

The API startup now refuses to run without a MongoDB URI and a JWT secret of at least 32 characters. Render generates the JWT secret from the Blueprint.

## MongoDB Atlas network security
Use the Atlas/Render integration guidance to configure the Atlas AWS cluster and add the Render service's static outbound IP addresses to the Atlas IP access list. Do not use `0.0.0.0/0`) as a permanent shortcut; it permits connections from any IP. Create a dedicated least-privilege database user and keep its password only inside the Render secret variable. See the official [MongoDB Atlas + Render integration](https://www.mongodb.com/docs/atlas/reference/partner-integrations/render/).

## Manual approval
Creating the Blueprint provisions two Render services and may incur charges depending on selected plans and usage. Review the plan and service list in Render before selecting **Deploy Blueprint**. No paid resources should be approved without checking the current pricing.
