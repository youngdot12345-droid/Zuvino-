# Zunivo

**Watch. Connect. Discover.**

Zunivo is an Android-first social entertainment concept focused on short-form video discovery, creator profiles, and community interaction.

## Current starter
- Responsive dark interface for mobile and desktop
- For You, Following, and Trending feed tabs
- Featured video-style preview card
- Like, follow, save, and share interactions
- Explore, Create, Inbox, and Profile navigation placeholders

## Run locally
Install Node.js 22, copy `.env.example` to `.env.local`, then run `npm install` and `npm run dev`. Open the local URL printed by Vite (normally `http://localhost:5173`). The authentication SDK requires the Vite build; opening `index.html` directly as a file will not work.

## Database and authentication foundation
- Neon PostgreSQL project `zunivo` is provisioned (PostgreSQL 16, main branch).
- Neon Auth using Better Auth is enabled.
- Email/password sign-in is enabled and email verification is required using one-time codes (OTP).
- The application schema has been applied to the live database: profiles, videos, follows, likes, comments, saved videos, and content reports.
- Row-level security (RLS) is enabled on all seven application tables. No client-facing policies have been added yet, so direct client access is intentionally blocked until authorization rules are designed and tested.
- Use only a trusted server-side backend with protected credentials while policies and user-scoped access are being completed. Never put a database connection string or server key in browser code or Git.
- The shared Neon email sender is for development/testing; configure a verified production SMTP sender before public launch.
- The deployed app origin still needs to be added to Neon Auth's trusted origins before frontend integration.

## Authentication integration status
- The frontend now uses the official `@neon/auth` client through a Vite build.
- Sign-up, sign-in, and email verification-code submission are wired to the existing Neon Auth branch.
- `http://localhost:5173` is allowlisted for local development only. The production app origin has not been supplied or allowlisted.
- The browser reads the public Neon Auth URL from `VITE_NEON_AUTH_URL`; no database connection string or server secret is included.
- Copy `.env.example` to `.env.local` for local development. Never put database credentials or server secrets in a `VITE_` variable.
- The auth flow still needs a real browser test after installing dependencies and starting the Vite dev server. Email delivery on the shared Neon sender is for development/testing only.

## Planned next stages
1. Run the local build and test sign-up, email verification, sign-in, sign-out, and session restoration.
2. Add the final deployed app origin to Neon Auth's trusted-origin list.
3. Add user-scoped authorization policies or a secure server-side data access layer before exposing application data.
4. Build and test profile creation and the remaining social features.
5. Add video upload, playback, comments, follows, and messaging.
6. Package the Android app and integrate Google AdMob using test ad units first.
7. Complete privacy, consent, and store-readiness checks before release.

## Important
The current interface is a frontend prototype. Real authentication is provisioned in Neon, but the frontend is not connected yet. Video uploads, messaging, and live AdMob ads are not implemented.
