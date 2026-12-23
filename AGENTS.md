This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Project rules (Surya Meds Business app)

- This is the mobile app for the Surya Meds Business ordering website (`../suryameds_business`). The website stays in use; the app runs alongside it. One codebase builds Android and iOS (plus web).
- Business data comes only from the website's mobile API (`/api/mobile/*`, called through `src/lib/api.ts`) so prices, credit checks, stock and order rules match the website exactly. Supabase is used only for sign-in.
- Never put secret or service keys in the app. `EXPO_PUBLIC_*` values are built into the app and are public. Settings live in `.env.local` (git-ignored); document new ones in `.env.example`.
- The login session is stored by `src/lib/secure-storage.ts` (device keychain on Android/iOS, chunked; localStorage on web). Never store other data there.
- Responsive: use `useLayout()` (`src/hooks/use-layout.ts`) breakpoints, never hard-coded device checks. Phones get the floating icon-only tab bar; tablets and desktop get the sidebar. Screens use `Screen` from `src/components/ui.tsx`, which adds room for the floating bar.
- Colours, spacing and fonts come from `src/theme`, matching the website. Do not hard-code hex values in screens.
- React Native 0.88 / React 19: pass `ref` as a normal prop (no `forwardRef`); type refs with `ComponentRef<typeof X>`.
