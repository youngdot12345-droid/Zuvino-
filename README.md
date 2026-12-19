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

## Database foundation
- Added `database/schema.sql` as the first PostgreSQL schema blueprint for profiles, videos, follows, likes, comments, saved videos, and content reports.
- The schema is a source-controlled draft only; it has not been applied to a live database.
- Authentication credentials belong in a trusted identity provider, not in the app's own tables.

## Planned next stages
1. Select and provision the database/authentication service.
2. Apply and test the schema with access-control policies.
3. Build real signup, login, and profile flows.
3. Add video upload, playback, comments, follows, and messaging.
4. Package the Android app and integrate Google AdMob using test ad units first.
5. Complete privacy, consent, and store-readiness checks before release.

## Important
The current interface is a frontend prototype. It does not yet provide real accounts, uploads, messaging, database storage, or live AdMob ads.
