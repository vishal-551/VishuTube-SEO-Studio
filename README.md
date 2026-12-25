# VishuTube SEO Studio

AI-powered YouTube creator SEO workspace with a React + Vite frontend, Node.js + Express API, MongoDB-backed authentication, and Electron desktop shell.

## Project status

This repository is the public home for the VishuTube SEO Studio project. The UI includes Dashboard, AI SEO Generator, Video Analyzer, Keyword Research, Tags & Hashtags, Description Builder, Competitor Analysis, Thumbnail Analyzer, YouTube Tools, and Settings.

## Stack

- React + Vite
- Node.js + Express
- MongoDB + JWT
- Electron
- AI provider API (server-side key)
- YouTube Data API (public video metadata)

## Local setup

1. Install Node.js 20 or newer and MongoDB.
2. Copy `.env.example` to `server/.env` and configure credentials.
3. Install dependencies with `npm install`.
4. Start development with `npm run dev`.

Never commit API keys, JWT secrets, or database credentials. AI output and keyword suggestions should be validated; they are not guaranteed ranking metrics.

## Current limitations

Production readiness requires end-to-end testing, email verification, password recovery, payment integration, admin controls, OAuth-based channel analytics, and deployment hardening.