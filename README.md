# TsuGWeb Anime Universe

Build a public social network web application in Spanish named "TsuGWeb" ("Anime Culture Network — Your Anime Universe") dedicated exclusively to Otaku culture (Anime, Manga, FanArts, Cosplay, VTubers, Figures, and Gaming).



Use the three attached images as the visual system:

1. Verification badge ("TsuG verify"): scalloped/starburst badge with cyan-to-violet neon gradient and white checkmark.

2. Brand logo: stylized neon "T" icon with cyan/blue to violet/pink glow on a dark background.

3. Banner: dark neon cyber-anime cityscape with torii gate, sakura petals, and "TsuGWeb — Anime Culture Network / Your Anime Universe".



Design & layout:

- Dark cyber-anime theme (#050508 / #000000 background, #0E1018 / #141724 cards, #23283D borders, white text, cyan #00D9FF and violet #B537F2 neon accents).

- Twitter/X style layout with left sidebar (mobile bottom bar), center feed (max-width 600px) with tabs ("Para ti", "Siguiendo", "Clips") and category chips (Todo, Anime, Manga, FanArts, Cosplay, VTubers), plus short anime/cosplay/VTuber video clips & images with TikTok-style playback, likes, comments, repost/share, and bookmarks.

- Right sidebar with user/post/tag search, "Seguir" / "Siguiendo" buttons, trending topics, and verified creators.



Seeded accounts & profiles:

- Seed TWO admin accounts with `role = 'admin'` and `tsug_verified = true` (`verification_badge = 'staff'`): "Brennanxz" (@brennanxz) as main account with Admin Panel access, and "TsuGWeb" (@tsugweb) using the uploaded banner and logo.

- Full registration/login and public guest browsing.

- Instagram-style complete profiles showing followers ("Seguidores"), following ("Siguiendo"), posts count, bio, otaku tags, and "TsuG verify" badge.

- Strict own-profile editing only: users can ONLY edit their own profile (name, @handle, avatar, banner, bio, otaku tags) and never edit other users' profiles.

- Strict otaku-only content filter: if someone tries to post content unrelated to anime or similar otaku categories, block publication and show a clear Spanish error message.

This project was built with [Lovable](https://lovable.dev).

## Vercel deployment (full server, not static hosting)

`vercel.json` installs with the checked-in Bun lockfile and runs
`bun run build:vercel`. That command selects Nitro's `vercel` preset, which
generates Vercel Build Output API files under `.vercel/output`, including
server functions and public files. Keep the Vercel framework preset as
**Other** and clear any manually configured `dist` output directory or SPA
catch-all rewrites. Vercel consumes the generated output automatically.

The regular `bun run build` is unchanged so Lovable builds retain their own
hosting target. Do not deploy only `dist/client`: posting and admin actions
call the same-origin TanStack Start server and cannot work without it.

### Production services — required before going live

Hosting the server does not automatically copy Lovable Cloud's managed
secrets to Vercel. This repository intentionally contains no private keys.
The service-role key for the current Lovable Cloud backend is not available
for export. Do not substitute the publishable key for a private server key:
posting and admin actions require privileged access *after* their existing
authentication, moderation and role checks.

For a separately managed production backend, configure these in Vercel's
Environment Variables, using that backend's own configuration:

| Name | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Browser-accessible backend origin |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser's public client key |
| `VITE_SUPABASE_PROJECT_ID` | Public integration identifier |
| `SUPABASE_URL` | Server-accessible backend origin |
| `SUPABASE_PUBLISHABLE_KEY` | Public key used by server authentication |
| `SUPABASE_SERVICE_ROLE_KEY` | Private key for moderated inserts and authorized admin operations |

Never prefix a private key with `VITE_`. Moving to a separate backend also
requires migrating the database schema, policies, profile/signup triggers,
admin claims, accounts, storage and data; changing environment variables
alone does not migrate any of these. That migration is not part of this
deployment configuration change. Keep browser and server settings pointed
at the same production backend.

The existing AI moderation runs through Lovable's managed gateway. Its
managed authentication is not automatically available on Vercel; no
private gateway key is included or exported here. Until a supported
production AI connection is established, the existing server-side keyword
fallback remains in effect. Do not claim AI moderation is verified on
Vercel merely because the server is deployed.

Set the production authentication site URL to `https://tsugweb.vercel.app`
and allow `https://tsugweb.vercel.app/reset-password` for password resets
in the backend used for production. Google remains hidden on Vercel until
a real production OAuth integration is configured.

### Release checks

1. Import this repository in Vercel and deploy using the repository settings.
2. Verify Vercel generated a server function, not just a static directory.
3. Refresh `/`, `/auth`, `/u/tsugweb` and a real `/post/<id>` directly.
4. Check `/tsug-logo.png`, `/tsug-verify.png`, `/tsug-cover.jpg` and avatars.
5. Sign up with email/password, accept the legal documents and verify the
   new profile exists. Publish an anime post with an image and confirm it
   appears after refreshing; check unrelated content is rejected.
6. Sign in as the seeded administrator and verify registered users and
   verification approvals; confirm an ordinary user cannot perform them.

**Status:** Vercel build selection is configured. A real Vercel build,
deployment, production service setup, posting and Admin Panel still need
verification on that host. No deployment or backend migration was performed.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/015d8fe0-c69d-4299-96cd-2968d203bbee).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
