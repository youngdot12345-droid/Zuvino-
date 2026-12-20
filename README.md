# Zunivo

**Watch. Connect. Discover.**

Zunivo is an Android-first social entertainment concept focused on short-form video discovery, creator profiles, and community interaction.

## Current starter
- Responsive dark interface for mobile and desktop
- For You, Following, and Trending feed tabs
- Featured video-style preview card
- Like, follow, save, and share interactions
- Explore, Create, Inbox, and Profile navigation placeholders
- Visible Sign up / Log in entry point

## Android and AdMob setup
- Capacitor 9 is configured with Android application ID `com.zunivo.app`.
- The Google Mobile Ads / AdMob Capacitor plugin is installed.
- The Android manifest build step adds the AdMob App ID supplied for Zunivo.
- The app currently requests only Google's official Android test banner unit. The production ad unit is intentionally not enabled until the native build and consent flow are tested.
- Ads request consent first and use non-personalized requests by default. Advertising errors do not block app startup.
- The GitHub Actions workflow `.github/workflows/android-debug-apk.yml` builds a debug APK and uploads it as a workflow artifact. This is a test build, not a signed Play Store release.
- Live ads require an approved AdMob publisher account, the app's store/app-readiness review, and completed privacy/age-appropriate configuration. Do not click or interact with test ads to generate revenue.

## Run locally
Use Node.js 22. Copy `.env.example` to `.env.local`, then run `npm install` and `npm run dev`. Open the local URL printed by Vite (normally `http://localhost:5173`). Do not open `index.html` directly as a file; Vite is required to load the authentication SDK.

## Database and authentication foundation
- Neon PostgreSQL project `zunivo` is provisioned (PostgreSQL 16, main branch).
- Neon Auth using Managed Better Auth is enabled.
- Email/password sign-in is enabled and email verification is required using one-time codes (OTP).
- The application schema has been applied to the live database: profiles, videos, follows, likes, comments, saved videos, and content reports.
- Row-level security (RLS) is enabled on all seven application tables. No client-facing policies have been added yet, so direct client access is intentionally blocked until authorization rules are designed and tested.
- Use only a trusted server-side backend with protected credentials while policies and user-scoped access are being completed. Never put a database connection string or server key in browser code or Git.
- The shared Neon email sender is for development/testing; configure a verified production SMTP sender before public launch.

## Authentication integration status
- The frontend imports the official `@neon/auth` client and uses it for sign-up, sign-in, session lookup, and email OTP verification.
- The public Neon Auth URL is read from `VITE_NEON_AUTH_URL` in the local environment.
- `http://localhost:5173` is allowlisted for local development. The production app origin has not yet been supplied or allowlisted.
- The code has passed the repository's automated Vite build check. This confirms bundling, not successful real-world email delivery or browser authentication.
- Real signup, OTP delivery, OTP verification, sign-in, and session restoration still require a browser test.
- The shared Neon email sender is for development/testing only; use a dedicated verified SMTP sender before public launch.

## Planned next stages
1. Test sign-up, email verification, sign-in, sign-out, and session restoration in a browser.
2. Add the final deployed app origin to Neon Auth's trusted-origin list.
3. Add user-scoped authorization policies or a secure server-side data access layer before exposing application data.
4. Build and test profile creation and the remaining social features.
5. Add video upload, playback, comments, follows, and messaging.
6. Test the Android APK on a physical device and complete privacy, consent, age-appropriate ad settings, moderation, and store-readiness checks before enabling live ads.

## Important
The current Discover interface is a frontend prototype. Authentication calls are wired to Neon Auth but have not yet been validated through a real browser session. Video uploads and messaging are not implemented. Live advertising is not enabled; only test ads are configured.
