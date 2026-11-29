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
