# Deployment checklist

## Render blueprint
1. Push this repository to GitHub (already connected).
2. In Render, choose **New > Blueprint** and select this repository. Review the services in render.yaml.
3. Create a MongoDB database (MongoDB Atlas or another managed MongoDB) and set MONGODB_URI on the API service.
4. Set AI_API_KEY, optional AI_BASE_URL, and YOUTUBE_API_KEY in the API service environment.
5. Set CLIENT_ORIGIN to the exact deployed frontend origin, e.g. https://your-site.onrender.com.
6. Set VITE_API_URL on the static frontend to https://your-api.onrender.com/api, then redeploy the frontend.
7. Confirm the API /api/health response reports database connected and test registration, sign-in, SEO generation and video analysis.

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
