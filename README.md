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
Open `index.html` in a browser, or serve this folder with any static web server.

## Database and authentication foundation
- Neon PostgreSQL project `zunivo` is provisioned (PostgreSQL 16, main branch).
- Neon Auth using Better Auth is enabled.
- Email/password sign-in is enabled and email verification is required using one-time codes (OTP).
- The application schema has been applied to the live database: profiles, videos, follows, likes, comments, saved videos, and content reports.
- Row-level security (RLS) is enabled on all seven application tables. No client-facing policies have been added yet, so direct client access is intentionally blocked until authorization rules are designed and tested.
- Use only a trusted server-side backend with protected credentials while policies and user-scoped access are being completed. Never put a database connection string or server key in browser code or Git.
- The shared Neon email sender is for development/testing; configure a verified production SMTP sender before public launch.
- The deployed app origin still needs to be added to Neon Auth's trusted origins before frontend integration.

## Planned next stages
1. Add and test user-scoped authorization policies or a secure server-side data access layer.
2. Add the final deployed app origin to Neon Auth's trusted-origin list.
3. Connect the frontend to Neon Auth and the database without exposing secrets.
4. Build and test signup, login, email verification, and profile flows.
5. Add video upload, playback, comments, follows, and messaging.
6. Package the Android app and integrate Google AdMob using test ad units first.
7. Complete privacy, consent, and store-readiness checks before release.

## Important
The current interface is a frontend prototype. Real authentication is provisioned in Neon, but the frontend is not connected yet. Video uploads, messaging, and live AdMob ads are not implemented.
