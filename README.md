# AgentClip Mobile

A cross-platform (iOS / Android) mobile client for [AgentClip](https://agentclip.dev),
built with **Expo + React Native + TypeScript**. Capture text and links on the go, organise
them with tags, search by keyword or meaning, and let your MCP-enabled AI agents read them back
later.

> Single codebase, both platforms. The app talks to the existing AgentClip REST API — there is no
> separate backend in this repository.

## Features

- 🔐 **Sign in** with native Google Sign-In (`@react-native-google-signin`) or by pasting an API
  token. Tokens are stored encrypted on-device with `expo-secure-store`.
- 📋 **Browse** recent clips with pull-to-refresh and infinite scroll.
- 🔎 **Search** in two modes — classic **keyword** and **semantic** (vector) search.
- ✍️ **Create / edit / delete** clips with title, Markdown body, tags and an optional source URL.
- 📤 **Share-sheet capture** — a native iOS Share Extension and Android `SEND` intent
  filter (via `expo-share-intent`) let you share text/URLs from any app straight into AgentClip;
  the shared content pre-fills the new-clip form.
- 🙈 **Encrypted clips** are shown masked with a reveal toggle.
- 📡 **Offline awareness** — a banner appears when connectivity is lost (read-only cached data).

## Screenshots

<img src="assets/screenshots/home.png" alt="AgentClip — home screen" width="280" />

## Download & install

The app talks to an AgentClip backend. The default points at a hosted instance;
bring your own by setting `EXPO_PUBLIC_API_BASE_URL` or using the in-app
**Settings → Override base URL**.

- **Android** — download `AgentClip-<version>.apk` from the
  [latest release](https://github.com/0xkaz/agentclip-mobile/releases/latest),
  allow "Install unknown apps" for your
  browser or file manager, then open the APK. The release build is self-contained
  (no dev server needed).
- **iOS** — Apple does not allow installing apps from a file outside TestFlight /
  the App Store, so no iOS binary is distributed here. Build it yourself with
  Xcode (`npx expo run:ios`).

See [PRIVACY.md](./PRIVACY.md) and [TERMS.md](./TERMS.md) for the privacy policy
and terms of service.

## Architecture

The codebase is split into a framework-agnostic **core** and a thin **Expo UI** layer:

```
src/core/        Pure TypeScript — no React Native imports. Fully unit-tested.
  api/           HttpClient (fetch-based) + typed snippet/auth API calls
  auth/          Token model + Google OAuth URL/callback helpers
  lib/           Masking, search params, formatting, validation
  model/         Snippet domain types + parsing
  config.ts      Env-driven configuration resolver
src/             Expo/React Native layer
  adapters/      SecureStore-backed token & settings persistence
  store/         Zustand stores (auth, settings)
  hooks/         TanStack Query hooks for snippet CRUD/search
  api/           React context that binds the core client to live auth/settings
  components/    Reusable UI (ClipCard, SearchBar, Button, …)
app/             expo-router file-based routes (tabs, login, clip detail/editor)
tests/           Node test-runner unit tests over src/core
```

Keeping all business logic in `src/core` means it can be tested with a fast, lightweight toolchain
(`tsc` + the Node test runner) without booting a React Native runtime.

## Requirements

- Node.js 20+ and npm
- For device/simulator runs: the [Expo Go](https://expo.dev/go) app, or Xcode / Android Studio
- (Optional) `eas-cli` for store builds

## Getting started

```bash
npm install
cp .env.example .env   # then edit values

npm run start          # Expo dev server (press i / a / w for iOS / Android / web)
```

### Environment variables

Only `EXPO_PUBLIC_*` variables are embedded into the client bundle — never put server-side secrets
here.

| Variable                       | Description                                         | Default                       |
| ------------------------------ | --------------------------------------------------- | ----------------------------- |
| `EXPO_PUBLIC_API_BASE_URL`     | Base URL of the AgentClip REST API                  | `https://agentclip.0xkaz.com` |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth client id (leave blank to hide Google) | _(empty)_                     |
| `EXPO_PUBLIC_API_TIMEOUT_MS`   | Per-request timeout in milliseconds                 | `15000`                       |

The API base URL can also be overridden at runtime from the **Settings** tab.

> **Forking?** The committed defaults — the API host (`src/core/config.ts`), the
> bundle id / package `com.agentclip.mobile`, and the Google iOS URL scheme in
> `app.json` — are the **official build's** values. If you run your own AgentClip
> backend or publish your own build, change the API base URL, pick your own
> bundle id/package, and use your own Google OAuth client ids.

## Development

```bash
make help            # list all tasks
make lint            # typecheck the core + check formatting
make test            # run the core unit tests (Node test runner)
make typecheck-app   # typecheck the whole app (after `make install`)
make format          # auto-format with Prettier
make start           # Expo dev server
```

Please keep `make lint` and `make test` green before pushing.

### Local mock API

The default `EXPO_PUBLIC_API_BASE_URL` points at the hosted AgentClip API. To run the full app
(login, list, search, create, edit, delete, decrypt) offline — or on the **web** build, where the
hosted API's CORS policy may block `localhost` origins — start the bundled mock:

```bash
make mock        # http://localhost:8788, zero dependencies, permissive CORS
```

Then in the app open **Settings → Override base URL** and enter the mock URL (any non-empty API
token is accepted, then pull-to-refresh on Home):

- Web / iOS Simulator: `http://localhost:8788`
- Physical device (Expo Go): `http://<your-mac-LAN-ip>:8788` (e.g. `http://192.168.0.111:8788`)

### Troubleshooting

- **"Could not reach the API" / clips don’t load** — there’s no backend at the configured URL.
  Point `EXPO_PUBLIC_API_BASE_URL` (or the Settings override) at a real AgentClip API, or use the
  mock above. On the **web** build the API must also send permissive CORS headers.
- **Buttons in confirm dialogs do nothing on web** — fixed: the app uses a cross-platform dialog
  (`src/lib/dialog.ts`) because react-native-web does not implement `Alert.alert` with buttons.

## Building for stores

```bash
npm install -g eas-cli
eas login
make build           # eas build --platform all
```

EAS profiles live in `eas.json`.

## Google sign-in (native)

Google sign-in uses the native
[`@react-native-google-signin/google-signin`](https://react-native-google-signin.github.io/) SDK, so
it runs in a **development build** (not Expo Go). The app signs in on-device, obtains a Google **ID
token**, and POSTs it to the backend (`POST /auth/google/native`), which verifies the token against
Google's JWKS and returns an AgentClip bearer token. No client _secret_ is used on the device.

Create OAuth client ids in the
[Google Cloud Console](https://console.cloud.google.com/apis/credentials):

| Platform    | Create in Google Cloud                       | Set / used as                                                                            |
| ----------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Web**     | "Web application" client                     | `EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB` → passed as `webClientId`; becomes the ID token `aud` |
| **iOS**     | "iOS" client (bundle `com.agentclip.mobile`) | `EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS` + reversed-client-id URL scheme in `app.json`         |
| **Android** | "Android" client (package + signing SHA‑1)   | `EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID`                                                   |

- The **Web client id** is the important one: the native SDK returns an ID token whose audience is
  this id, and the backend verifies `aud` against it. Set it (or `EXPO_PUBLIC_GOOGLE_CLIENT_ID`) or
  the Google button stays hidden and users sign in with an API token.
- The **iOS reversed client id** goes in `app.json` under the
  `@react-native-google-signin/google-signin` plugin as `iosUrlScheme`
  (`com.googleusercontent.apps.<id>`), then re-run `npx expo prebuild`.
- **Android SHA‑1**: use the keystore that signs the build — `eas credentials` for EAS builds, or
  `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android`
  for local debug builds.
- **Backend contract**: `POST /auth/google/native` accepts `{ "idToken": "..." }` and returns
  `{ "token": "...", "tokenType": "Bearer" }`.

## Share extension (native)

The share target adds native code, so it runs in a **development build**, not Expo Go:

```bash
npx expo prebuild              # generates ios/ and android/ with the extension
npx expo run:ios               # or: eas build --profile development
npx expo run:android
```

Configuration lives in `app.json` under the `expo-share-intent` plugin
(`iosActivationRules`, `iosAppGroupIdentifier`, `androidIntentFilters`). The runtime wiring is in
`src/components/ShareIntentHandler.tsx`, which routes shared content to the clip editor.

## Running on macOS

| Goal                           | How                                                                 |
| ------------------------------ | ------------------------------------------------------------------- |
| Core logic / unit tests        | `make test` (no simulator needed)                                   |
| UI quickly (no native modules) | `npm run web`, or Expo Go on a device — share extension is inactive |
| iOS Simulator (full app)       | Xcode + `npx expo run:ios`                                          |
| Android Emulator (full app)    | Android Studio + `npx expo run:android`                             |
| Share extension + native OAuth | Requires a dev build (`expo run:*` or `eas build`), not Expo Go     |

macOS can build and run the **iOS** target locally (Xcode). Android also works via Android Studio.

## API contract

The client expects the following AgentClip REST endpoints:

| Method | Path                        | Purpose                                |
| ------ | --------------------------- | -------------------------------------- |
| GET    | `/api/snippets`             | List clips (`limit`, `cursor`)         |
| GET    | `/api/snippets/search`      | Search (`q`, `mode`, `limit`)          |
| GET    | `/api/snippets/:id`         | Fetch a clip                           |
| POST   | `/api/snippets`             | Create a clip                          |
| PATCH  | `/api/snippets/:id`         | Update a clip                          |
| DELETE | `/api/snippets/:id`         | Delete a clip                          |
| POST   | `/api/snippets/:id/decrypt` | Decrypt an encrypted clip              |
| POST   | `/auth/google/native`       | Exchange a Google ID token for a token |

All requests send `Authorization: Bearer <token>`. A 401/403 signs the user out automatically.

## License

MIT — see [LICENSE](./LICENSE).
