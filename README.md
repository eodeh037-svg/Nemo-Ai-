# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Connect the backend

The app reads the backend URL from `EXPO_PUBLIC_API_URL`. Copy `.env.example` to `.env`, then restart Expo whenever the value changes:

```bash
cp .env.example .env
npx expo start
```

- iOS simulator and Expo web on this machine can use `EXPO_PUBLIC_API_URL=http://localhost:5000`.
- A physical Android device resolves `localhost` to the phone, not this Mac. Put the phone on the same Wi-Fi network and use this Mac's LAN address instead, for example `EXPO_PUBLIC_API_URL=http://192.168.1.24:5000`. Find it with `ipconfig getifaddr en0` on macOS. The backend listens on all interfaces by default; make sure the Mac firewall allows inbound connections on port `5000`.
- Expo web sends an `Origin` header, so set the backend's `CLIENT_URL` to the exact Expo web origin (for example `http://localhost:8081`, or the LAN equivalent). Native apps do not depend on CORS.
- Do not put secrets in `EXPO_PUBLIC_*` variables; these values are public in the app bundle.

Access and refresh tokens are stored with `expo-secure-store` on iOS and Android. SecureStore has no web implementation, so web sessions are memory-only and must be signed in again after a reload.

## Financial onboarding and currency

New accounts are taken through an eight-step financial onboarding flow after registration. Answers are saved to the authenticated user's profile as they move between steps, so closing the app and signing back in resumes at the same step. Completing onboarding marks the profile complete and sends the user straight to the dashboard on later sign-ins.

The backend exposes these authenticated endpoints:

- `GET /api/financial-profile`
- `PUT /api/financial-profile` (partial updates, including `onboardingStep`)
- `POST /api/financial-profile/complete`

`userId` always comes from the JWT, never the request body. Currency codes are validated against a maintained ISO 4217 list (`Intl.supportedValuesOf('currency')` with a bundled fallback).

The selected currency is the only formatting source used across the dashboard, budgets, goals, insights, transactions, and Nemo's demo responses. Formatting lives in `src/lib/currency.ts` and uses `Intl.NumberFormat`. **No automatic conversion is performed** — changing the display currency does not change stored amounts.

Run the checks with:

```bash
npx tsc --noEmit
npx expo lint
npm test
npm run test           # inside backend/
```

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
