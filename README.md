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
- A Neon PostgreSQL project named `zunivo` is provisioned (PostgreSQL 16, main branch).
- Neon Auth using Better Auth is enabled for the project.
- Email/password sign-in is enabled and email verification is required.
- Email verification is configured to use one-time codes (OTP).
- The current shared Neon email sender is for development/testing; configure a verified production SMTP sender before public launch.
- No production app origin has been allowlisted yet; add the final deployed app origin before connecting the frontend.
- `database/schema.sql` defines the application tables, but that application schema has not yet been applied to the live database.
- Do not expose database connection strings, server keys, or other secrets in frontend code or Git.

## Planned next stages
1. Apply the application schema and add row-level security policies.
2. Add the final app origin to the authentication trusted-origin list.
3. Connect the frontend to Neon Auth and the database through a secure server-side layer.
4. Build and test signup, login, email verification, and profile flows.
5. Add video upload, playback, comments, follows, and messaging.
6. Package the Android app and integrate Google AdMob using test ad units first.
7. Complete privacy, consent, and store-readiness checks before release.

## Important
The current interface is a frontend prototype. Real authentication is provisioned in Neon, but the frontend is not connected yet. Video uploads, messaging, and live AdMob ads are not implemented.
