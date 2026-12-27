# Skyline Explorer

The standalone Cloudflare Worker serves the flight archive, community submissions and votes, and authenticated moderation. Its preview is on a separate workers.dev hostname with an isolated D1 database. The preview reuses approved site assets and adds the Explorer links to the approved Skyline response. The existing site configuration has no new production routes or bindings.

## Run and verify

Use Node 22.13 or newer for the SQLite-backed tests.

```sh
node --test tests/*.test.mjs
wrangler d1 migrations apply DB --local --config explorer/wrangler.jsonc
wrangler dev --local --config explorer/wrangler.jsonc
```

Supply `VISITOR_SECRET` and `ADMIN_PASSWORD` as protected Worker secrets or ignored local development variables. The administration username is `skyline`. Moderators can approve destinations, optionally place an approximate public map marker, close voting, mark progress, remove a destination or add and edit a verified flight. Votes are recorded only for open destinations. No community candidates or votes are seeded.

The rate limit stores keyed, expiring network hashes rather than raw IP addresses. The voting cookie stores a signed random browser identifier. A short-lived network restriction can also affect people sharing a connection. These checks limit easy repeat voting without asserting verified identity.

## Flight sources

- Green Acres Glamping is verified in [Green Acres From Above](https://www.youtube.com/watch?v=2LNXfJaJ--E). Its operator identifies the location as Lea, Herefordshire. The map marker represents the village.
- [2026 From Above](https://www.youtube.com/watch?v=thIa5NoHoto) credits the NEWITT MEDIA track Neon Aetherway and publishes chapters for Brockworth and Coopers Edge at 00:09, Gloucester Prison at 03:11, and the Ancient Ram Inn at 03:44.
- The three preview stills are from the existing graded aerial compilation at 05:42, 02:20 and 03:50. Gloucester Prison uses the existing approved gallery photo.
- The database seed includes approximate public location sources. It contains no launch coordinates.

The Workers preview is for review. Any future production integration needs explicit approval, a separately configured production database and secrets, and a deployment plan for the existing custom domain.

## Cinematic collection and future flights

Add each verified date, film ID, track, resolution and description in `collection.mjs`. Reuse the location key for return visits or add a rounded filming-area location. Use an ID that stays unique across years. Put the official 16:9 WebP at the path defined by `photo()`. Run `node explorer/build-collection.mjs` from the repository root to regenerate the collection and thumbnail imports. The map archive gets the same records and derives the year filter from their dates. Subsequent years appear below the 2026 films in the showcase. No page template or main-site deployment is needed for a new flight.

## December 2026 production release

The two live `/skyline*` routes are owned by `newitt-skyline-explorer`. The Explorer serves the map, community and admin routes, and uses its existing `SITE` service binding to attach the showcase to the approved site’s Skyline page. Ship the Explorer candidate only. Releasing this repository’s root static site would replace the separately approved homepage.

- Main website rollback point: Cloudflare version `60250ebf-91c9-4e9a-8910-29bcd673356c` in deployment `45279b01-59bf-4081-bb76-286db01a71a0`.
- Explorer rollback point: Cloudflare version `50973132-b6c8-41fb-acf2-9c1022048fcd` in deployment `bb5b9e40-5a0f-4af6-becc-94f8c6096aab`.
- The approved source commit is `241801f3111abcb91f6e6347641a2e13bc83b4e8`. Published to `newitt-skyline-explorer` as version `a1065a5b-c071-48a3-9caf-d8c4c43a29c9` in deployment `1cea2e5d-046b-4027-998a-998c80a70730` on 3 December 2026. The production D1, SITE binding, secrets and routes were retained. This release has no database migrations.
- [Live collection](https://www.newittmedia.co.uk/skyline#explore-flights) · [Live map](https://www.newittmedia.co.uk/skyline-explorer/flights#flights).
- Live checks covered the canonical domain redirect, main pages, eight public YouTube films and official thumbnails, seven dated records, six markers, both Brockworth entries, the playlist, soundtrack credits, SoundCloud embed, community form and admin authentication gate. Safari checked the collection, embedded player and map controls, including the narrow layout and navigation. Chrome was unavailable. A physical iPhone was not used. Voting and suggestion writes were covered by the local test suite.
- For a future release, package a candidate with `wrangler deploy --dry-run --config explorer/wrangler.production.jsonc --outdir /tmp/skyline-release`. If this release needs rollback, redeploy the recorded Explorer version. The recorded main website version is still active.
