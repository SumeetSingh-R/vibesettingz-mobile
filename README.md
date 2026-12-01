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

The parts that must never disagree between the app and the site are shared, not rewritten: the
database address, the languages and translations, the vibe score, filters and profile choices
(`meet.js`), the chart geometry and house readings (`kundli.js`, `wheel.js`), and the matching maths
from the chart engine. They are edited in the website's repository and copied here, each at the path it
has there:

```bash
npm run sync:shared -- ../path/to/website-repo
```

Copies live in `src/shared` (see `src/shared/SOURCE.md` for the website commit they came from). Never
edit them here. English text is the key for every translation, exactly as on the website, so a line
written the same way in both places is translated once.

Not shared yet, and so written twice: the wording lists inside the Today's vibe screen (house topics,
Moon phases). A line the app shows that the website does not must be added to the website's
`web/src/lib/appStrings.js` and its Hindi seed, or it stays in English in every language.

## What is built

Every member-facing feature of the website. Screens live in `src/app` (one file per address, as Expo
Router wants) and anything shared by two addresses in `src/screens`.

| On the website | In the app |
| --- | --- |
| Home page: horoscope by sign, try-it-first chart, language | `src/app/index.tsx` |
| Sign in, create account, Google | `src/app/sign-in.tsx` |
| Last step of joining: birth details, world place search | `src/app/welcome.tsx`, `src/components/birth-form.tsx` |
| Today's vibe (Western or Vedic) | `src/app/(tabs)/today.tsx` |
| My charts, add a person, delete | `src/app/(tabs)/charts.tsx`, `(member)/charts/new.tsx` |
| Chart page: reading in plain words, Western wheel, Vedic kundli (birth, Moon, Navamsa), houses, dasha, ask | `(member)/charts/[id].tsx`, `src/components/chart-view.tsx`, `kundli.tsx`, `western-wheel.tsx`, `chart-reading.tsx`, `ask-chart.tsx` |
| Ask your chart | `(member)/ask.tsx` |
| Chart match (36-point kundli match, Western synastry) | `(member)/chart-match.tsx` |
| Vibe match: swipe, browse, why you fit, the match moment | `src/screens/discover.tsx`, `src/components/why.tsx` |
| A person's page, like, pass, report or block | `src/screens/person.tsx`, `src/components/report.tsx` |
| My Vibe match profile and photos | `(member)/me/index.tsx`, `src/components/photo-grid.tsx`, `src/lib/photos.ts` |
| Who I want to meet (filters), pause, delete the profile | `(member)/me/preferences.tsx` |
| Chats: list, live messages, typing, seen, unmatch, block, report | `src/screens/chats.tsx`, `src/screens/chat.tsx`, `src/lib/inbox.tsx` |
| Notifications, unread counts | `(member)/notifications.tsx`, the Chats tab's count |
| Vibe check invite link, and opening one | `(member)/invite.tsx`, `(member)/m/[code].tsx` |
| Family mode, and opening a family invite | `(member)/family/index.tsx`, `(member)/f/[code].tsx` |
| A helper's view of someone's matches and chats | `(member)/family/[person]/…`, `src/lib/acting.tsx` |
| Profile: birth details, language (all 17), system, sign out, delete account | `src/app/(tabs)/profile.tsx` |

Who sees what is decided in one place, `src/app/_layout.tsx`: signed out, the welcome and sign-in
screens; signed in without birth details, the joining step (or Family, for someone who only helps a
relative); otherwise the five tabs and everything that opens on top of them.

**Not in the app, on purpose**

- The admin portal stays on the website. An admin's notification rows open it in the browser.
- Legal pages (About, Terms, Privacy) open the website's pages, so there is one copy of each.
- Alerts while the app is closed. The website's are browser alerts, which a phone app cannot use. The
  app needs its own: Apple and Google push credentials, a table on the server for each phone's address,
  and the server sending to Expo. Until then the Notifications screen says alerts show only while the
  app is open, which is also what the website says today (its alert keys are not set yet).

**Before the first build**

1. Google sign-in comes back to the app only if the app's address is allowed. In the database's
   dashboard: Authentication, URL Configuration, Redirect URLs, add `vibesettinz://**`. Without it,
   Google sign-in finishes on the website instead of in the app.
2. Apple requires "Sign in with Apple" in any iPhone app that offers Google sign-in. It is not built:
   it needs the Apple developer account. For an App Store release either add it or hide Google on
   iPhone. An Android test build is not affected.
3. The app talks to the website's backend at `EXPO_PUBLIC_API_URL` (default: the Netlify address). The
   live website is still the older version, so two things differ until the website is deployed again:
   Today's vibe is written the Vedic way even for a Western-first member, and the app's own 22 lines
   are not yet in the translations it serves.

## Testing screens without a phone or real accounts

```bash
EXPO_PUBLIC_STANDIN=1 EXPO_PUBLIC_API_URL=http://localhost:3311 npx expo start --web
```

With `EXPO_PUBLIC_STANDIN=1` the browser build answers every request (sign-in, the database, the
website's `/api`) in the page, from the same stand-in backend and sample people as the website's
clickable prototype (`src/dev/standin.web.ts`, `src/shared/web/src/demo`). Only place search goes out,
to `EXPO_PUBLIC_API_URL`; run the website there (`npx next start -p 3311` in its repository). In the
browser console, `await standin.signInAs('u')` signs in as the sample member, `'h1'` as her family
helper. None of this is in a phone build: `src/dev/standin.ts` is what Android and iOS get, and it
does nothing.

## Running it

```bash
npm install
npx expo start          # then open it in Expo Go, or press w for a browser
npm run typecheck
```

Use `npx expo install <package>` to add libraries, so versions match this Expo release (SDK 58).
`AGENTS.md` carries Expo's own notes for anyone (or any AI assistant) changing this code.

## Expo project and builds

The app is linked to the Expo project `@sumeet-group-of-companies/vibesettingz`: `owner`, `slug` and the
project's ID (`extra.eas.projectId`) are in `app.json`.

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

- `npm run typecheck` passes.
- `npx expo export` bundles for Android and for iOS; neither bundle contains the sample data.
- Every screen in the table above was opened and used in the browser build on the stand-in backend, at
  phone size: joining with a new account, the birth form's checks, place search, both chart drawings and
  their house panels, the reading, asking a question, adding and deleting a chart, chart match in both
  systems, the deck, liking, browsing, a person's page, the profile editor with a photo upload, filters,
  chats (sending, safety options, report), notifications, invites, family mode from both sides, switching
  language, deleting the account (up to the confirmation), signing out, and the try-it-first chart.
- **Not checked, because it needs a phone or the live database:** anything on a real Android phone or
  iPhone (the keyboard over the message box, the photo picker, the native tab bar, fonts for the chart
  symbols); real sign-in, Google sign-in, photo storage and live messages against the real database.
  The first build is where these get checked.
- The experimental React Compiler is switched off in `app.json`. It reads values earlier than this
  code, ported from the website, expects, and broke the chart page.
- `npx expo lint` and `npx expo-doctor` could not reach Expo's servers from where this was written.
