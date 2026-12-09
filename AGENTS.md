This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands and dependencies

Use npm and the tracked `package-lock.json`. Install dependencies with `npx expo install <package>` to resolve SDK-compatible versions. Review and include the lockfile changes. Prefer recommended Expo modules and check available skills before adding dependencies.

- Start the app with `npx expo start`.
- Diagnose dependency or configuration issues with `npx expo-doctor`. Use `npx expo install --fix` to correct incompatible package versions.
- On a fresh checkout, generate typed routes with `npx expo customize tsconfig.json`.
- Run `npm run check` before declaring work done. It runs ESLint, strict TypeScript checks, and Prettier.

## FitLoot code

- Keep Expo Router screens and layouts in `src/app/`, reusable UI in `src/components/`, persistence in `src/data/`, timer behavior in `src/timer/`, and workout models in `src/workout/`.
- Expo Router treats every file under `src/app/` as a route or layout. Keep all non-route code elsewhere. `_layout.tsx` files define navigators.
- Use typed Expo Router destinations. Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`. Use `@/` for cross-directory imports.
- Keep render pure with React Compiler enabled. Use `StyleSheet.create` and tokens from `src/theme`. Keep literal colours in palettes.
- Light and dark switch live. Never read a palette at module level: build styles with `const useStyles = makeStyles((c) => StyleSheet.create({...}))` and call `useStyles()` / `usePalette()` inside components. New colour roles go in both `light` and `dark` in `src/theme/palettes.ts` and must keep text at 4.5:1 or better.
- Give interactive controls accessible names and roles. Keep comments short and explain why.
- Preserve versioned AsyncStorage envelopes. Handle previously persisted versions when changing a schema.

## Known pitfalls

- Expo Router renders web screens in Node during static rendering. Guard browser-only APIs such as audio and wake locks at the screen boundary.
- With SDK 58 typed routes, dynamic routes require object hrefs such as `{ pathname: '/workout/[id]', params: { id } }`. A `workouts/index.tsx` beside a dynamic route confused the generator, so keep the list at `src/app/workouts.tsx` and the builder at `src/app/workout/[id].tsx`.
- Web keeps earlier stack screens mounted. Use `useId()` for SVG gradient and clip IDs so each instance has unique references.
- On web, an absolutely positioned SVG paints above later static siblings. Give overlays an explicit `zIndex`.
- Web ignores `adjustsFontSizeToFit`. Size text explicitly, as `fitFont` does in `KettlebellClock`.
- On web, `Animated.createAnimatedComponent` on a react-native-svg element forwards `collapsable` to the DOM. Drop that prop in a wrapper, as `RingCircle` does.
- Use JS-driven Animated (`useNativeDriver: false`) where web support matters. Keep per-frame work out of React state.

## Native builds and secrets

Do not hand-edit generated files in `.expo/`, `android/`, or `ios/`. Configure native behavior in app configuration and config plugins. Expo Go includes its bundled native modules. After adding native code outside that set, make a development build locally with `npx expo run:ios` or `npx expo run:android`, or in the cloud with `npx eas-cli@latest build --profile development`. Use EAS for cloud builds, signing, submissions, and over-the-air updates. [EAS documentation](https://docs.expo.dev/eas/index.md)

Never commit secrets. Keep credentials and signing material out of Git. Treat `EXPO_PUBLIC_*` values as public. Use placeholders in `.env.example`.

## Commits and collaboration

Commit only when the owner asks to commit. Push only when the owner asks to push. A request to commit and push authorizes both. Direct to `main` is the default. Use a short-lived branch and PR when requested, and recommend that workflow for risky changes. Concurrent agents use separate worktrees.

Use `type(scope): imperative summary`, with an optional scope. Types are `feat`, `fix`, `refactor`, `docs`, `chore`, `ci`, `test`, and `style`. For example, `fix(timer): preserve pause on resume` on `fix/timer-resume`.
