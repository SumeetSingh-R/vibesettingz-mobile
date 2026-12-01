# vibesettinz for iOS and Android

The phone app for vibesettinz, built with Expo (React Native). It is a second front end, not a second
product: it signs in to the same accounts, reads the same database and calls the same backend as the
website. Nothing about a member lives only in the app.

This repository is private and separate from the website's (`SumeetSingh-R/vibesettingz`), so the two
are released on their own schedules and their histories never mix.

## How it relates to the website

| | Website | This app |
|---|---|---|
| Accounts, data, photos, live chat | Supabase project `astro-book-app` | the same project |
| Charts, readings, matching, place search | the website's `/api` (Node.js) | the same `/api`, called over the internet |
| Chart engine (Swiss Ephemeris) | runs on the server | never on the phone; the app only shows what the server calculated |
| Screens | React for the browser | written again here in React Native |

`src/lib/config.ts` holds the two addresses: the database (from `src/shared/public.mjs`) and the
website, whose `/api` the app calls. Set `EXPO_PUBLIC_API_URL` to point at another copy of the website
(see `.env.example`).

The website must be deployed with the backend the app expects. Today's vibe sends `system`
(`western` or `vedic`); a website version from before that was added ignores it and answers the Vedic
way, which the screen also knows how to show.

## Files copied from the website

A few files are shared so the app and the site can never disagree: the database address, the list of
languages, the translations, and the maths that keeps chart symbols from overlapping. They are edited
in the website's repository and copied here:

```bash
npm run sync:shared -- ../path/to/website-repo
```

Copies live in `src/shared` (see `src/shared/SOURCE.md` for the website commit they came from). Never
edit them here. English text is the key for every translation, exactly as on the website, so a line
written the same way in both places is translated once.

Not shared yet, and so written twice: the wording lists inside the Today's vibe screen (house topics,
Moon phases). When the vibe score and filters come to the app, move `meet.js` and those lists into
files the sync script can copy.

## What is built

- **Welcome** (`src/app/index.tsx`): what the app is, and today's horoscope by sign, which needs no
  account. Western first or Vedic first by the device's time zone, as on the website.
- **Sign in / create account** (`src/app/sign-in.tsx`): email and password. The session is kept on the
  device.
- **Today's vibe** (`src/app/(tabs)/today.tsx`): the member's day from their own chart, in either system.
- **Profile** (`src/app/(tabs)/profile.tsx`): language (English, Hindi, Hinglish and the six starter
  world languages), astrology system, sign out.
- **Vibe match, Chats, My charts**: tabs that say plainly they are not built yet.

Members' screens open only when signed in (`Stack.Protected` in `src/app/_layout.tsx`).

## What comes next, in order

1. Birth details: the form with the world place search, so a new member can finish joining in the app.
2. My charts: the chart wheel (`react-native-svg`, using `src/shared/wheel.js`) and its explanation; Ask.
3. Vibe match: profile and photos, filters, the deck and browse, likes.
4. Chats: live messages, typing, read receipts; alerts on the phone (Expo push, with a new table on the
   server for each phone's address).
5. Family mode and invite links that open the app.
6. Sign in with Google and with Apple.
7. Store preparation: screenshots, privacy forms, test releases. Android first.

Admin screens stay on the website.

## Running it

```bash
npm install
npx expo start          # then open it in Expo Go, or press w for a browser
npm run typecheck
```

Use `npx expo install <package>` to add libraries, so versions match this Expo release (SDK 58).
`AGENTS.md` carries Expo's own notes for anyone (or any AI assistant) changing this code.

## Expo project and builds

The app belongs to the Expo project `@sumeet-group-of-companies/vibesettingz` (`owner` and `slug` in
`app.json`). One step is left to finish the link, and it needs someone signed in to that Expo
organisation:

```bash
npx eas-cli@latest init      # finds the existing project and writes its ID into app.json
```

Builds are made in Expo's cloud, so no Mac is needed for iOS. `eas.json` has two kinds:

```bash
npx eas-cli@latest build --profile preview --platform android   # an .apk to install on a phone for testing
npx eas-cli@latest build --profile production --platform all    # what is sent to the stores
```

The first build for each platform asks for signing details; let Expo create and keep them. An iOS build
needs the Apple developer account, an Android store build needs the Google Play one.

## Decisions still open

- **App identifiers.** `com.vibesettinz.app` for both stores, under the product's own domain,
  `vibesettinz.com`. It cannot be changed after the first release.
- **Web address.** The app calls the website at `astro-book-app.netlify.app` (`src/lib/config.ts`).
  Once `vibesettinz.com` serves the website, change that one line, and add the domain's link files so
  invite links open the app.
- **Developer accounts.** Apple and Google accounts, personal or company, are not set up.
- **Licence.** No licence file: the code is private and all rights are reserved.

## Checked so far

- Type-check passes, and the app bundles for Android and for iOS (`npx expo export`).
- The welcome and sign-in screens were run in a browser build against the website's backend: the
  horoscope loads in both systems, the sign-up form validates, and a member's address does not open
  while signed out.
- Not yet run: anything on a real phone, and the signed-in screens against real accounts.
- Lint is not set up; Expo's lint setup needs a download that was not available where this was written.
  Run `npx expo lint` once to add it.
