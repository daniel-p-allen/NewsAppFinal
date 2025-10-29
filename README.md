NewsAppFinal – README
# NewsAppFinal

## Overview
NewsAppFinal is a full-stack news application developed as part of a Deakin University unit. It presents news articles and related stories in a clean, responsive interface. Questions can be written and subsequently answered by users. The system integrates a React frontend with Firebase authentication, serverless backend logic via Netlify Functions, and Stripe checkout for premium features.

## Features
- Responsive React interface for news headlines and story details
- Clickable top stories and related news navigation
- Clickable top stories and related news navigation
- User authentication using Firebase (Login / Signup)
- Serverless backend powered by Netlify Functions
- Stripe checkout integration for premium or paid access
- Deployed via Netlify with continuous deployment from GitHub
- Environment variables stored securely in `.env` and excluded from source control

## Tech Stack
- **Frontend:** React, JSX, Tailwind CSS, HTML
- **Backend:** Node.js, Express (via Netlify serverless functions)
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication
- **Payments:** Stripe Checkout API
- **Deployment:** Netlify (linked to GitHub main branch)

## Project Structure
client/                # React frontend
  ├── components/      # Reusable UI components (NewsCard, QuestionCard, etc.)
  ├── pages/           # Page views (Home, NewsDetail, Login, etc.)
  ├── firebase.js      # Firebase configuration
server/                # Backend setup and service configuration
netlify/functions/     # Serverless backend endpoints (e.g., Stripe checkout)
public/                # Static frontend files (images, manifest, favicon)
.netlify/              # Local Netlify build metadata (ignored)
.gitignore             # Security exclusions for .env, .DS_Store, node_modules
netlify.toml           # Netlify deployment configuration

## Security
- No API keys or private tokens are committed to source control
- `.env` file and other sensitive configuration excluded using `.gitignore`
- Git history cleaned and verified before public release

## Deployment
The project is continuously deployed from the `main` branch using Netlify.

**Build Command:**
npm run build

**Publish Directory:**
client/build

**Functions Directory:**
netlify/functions

## License
n/a

## Author
**Daniel Allen**
Bachelor of Information Technology (Application Development)
Deakin University

