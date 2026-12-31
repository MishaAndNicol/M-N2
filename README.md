# two story

A private site for two people: home split between two cities, a diary
(Memories), and a synced Watch room. Next.js 15 static export for
GitHub Pages. The whole site sits behind Firebase sign-in; only the
two accounts exist, and Firestore rules allow only their UIDs.

## Pages

- **Home** - two cities, local clocks, day phases
- **Memories** - diary spread; entries live in Firestore collection
  `memories` (see `MIGRATION-memories.md`), photos in Cloudflare R2
- **Watch** - synced player, chat, shared playlist; state in Firestore

Personal content (diary text, schedules, bios) is deliberately NOT in
this repository or the JS bundle. Keep it that way: new personal data
goes to Firestore behind the two-UID rules, never into code.

## Configuration

Copy `.env.example` to `.env.local`. All variables are `NEXT_PUBLIC_*`
client config (normal for Firebase); real protection is Firestore
Security Rules, not secrecy of these values.

## Deploying to GitHub Pages

1. `next.config.ts` hardcodes `REPO_NAME` for the Pages `basePath`;
   update it if the repository is not named `M-N`.
2. Settings -> Secrets and variables -> Actions: add each variable
   from `.env.example` as a repository secret.
3. Settings -> Pages -> Source: **GitHub Actions**.
4. Push to `main`; the workflow builds and deploys.

Note: GitHub Pages from a private repository requires a paid plan.
On the free plan the repository must be public, which is exactly why
no personal content lives in the code.

## Media

Photos and videos are served from a public Cloudflare R2 bucket by
direct URL. Anyone with a direct link can open a file; the diary
links themselves are only visible after sign-in via Firestore.
