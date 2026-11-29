# Chat App

A JavaScript-only Expo chat app with Firebase Authentication, a Firebase-backed chat server, image sharing, read receipts, unread counts, and Expo push notifications.

## Features

- Email and password registration, login, logout, and password reset.
- Authenticated account profiles, user discovery, and duplicate-safe direct chats.
- REST and WebSocket chat server backed by Cloud Firestore.
- Ordered live messages, delivery/read state, unread badges, and live chat previews.
- Local draft persistence, camera/gallery image selection, preview-before-send, and Firebase Storage uploads.
- Dark appearance preference, notification settings, and chat deep links from notifications.
- Firebase Security Rules for profiles, conversations, and participant-only media access.

## Projects

- `Chat App/` contains the Expo client.
- `Mobile_app_dev/chat-server/` contains the authenticated Node.js chat server. The previous seeded chat demo is no longer used by the app.

## Requirements

- Node.js 20 or newer.
- A Firebase project with Email/Password Authentication, Cloud Firestore, and Cloud Storage enabled.
- Expo account/project and push credentials for remote notifications.
- A development build for remote notifications. Expo Go does not support remote push notifications in SDK 53 and later.

## Firebase client setup

1. Copy `.env.example` to `.env` in this folder.
2. Fill in the six `EXPO_PUBLIC_FIREBASE_*` values from Firebase project settings.
3. Set `EXPO_PUBLIC_CHAT_SERVER_URL` to the server URL. For a phone on the same Wi-Fi as your computer, use the LAN address printed by the chat server, such as `http://192.168.1.10:3001`.
4. Configure an EAS project, then set `EXPO_PUBLIC_EAS_PROJECT_ID` in `.env`. This is required when enabling push notifications.

Firebase client config values are intended to be public app configuration. Never place a Firebase Admin service account key or other private server secret in this file.

## Chat server setup

In `Mobile_app_dev/chat-server/`:

```sh
npm install
cp .env.example .env
```

Set `FIREBASE_PROJECT_ID` and `FIREBASE_STORAGE_BUCKET`. For local development, configure Google Application Default Credentials, or set `GOOGLE_APPLICATION_CREDENTIALS` to an absolute path to a Firebase service account JSON file stored outside the repository. Never commit that service account file.

Start the server:

```sh
npm start
```

The server prints the LAN address to use in `EXPO_PUBLIC_CHAT_SERVER_URL`. The health endpoint is `/health`. All `/api/*` routes require a valid Firebase ID token. In production, deploy behind HTTPS and restrict `ALLOWED_ORIGINS` to your web origins.

## Firebase security rules

From the `Chat App` directory, select the correct Firebase project and deploy the checked-in rules:

```sh
firebase use YOUR_FIREBASE_PROJECT_ID
firebase deploy --only firestore:rules,storage
```

The Storage rules read chat membership from Firestore. Firebase may ask you to enable cross-service rules access the first time these Storage rules are deployed.

The chat server uses the Firebase Admin SDK. Server SDK requests bypass Firestore Security Rules, so the server verifies Firebase ID tokens and checks chat membership before each protected operation. Do not expose service account credentials to the mobile app. If hosting on Cloud Run with a runtime service account, grant that service account permission to read Storage objects and to sign blobs with `iam.serviceAccounts.signBlob` so it can produce short-lived image URLs.

## Install and run the app

```sh
npm install
npx expo start
```

Open the app with a development build or a compatible simulator. For push notifications, install the Expo development build on a physical device and configure the required APNs/FCM credentials in EAS. The app requests notification permission only after the user enables message notifications in Settings.

## Image sharing

The image button asks whether to use the camera or photo library. The app requests the matching permission, shows a local preview, and uploads only when the user sends. Images are limited to JPEG, PNG, and WebP files up to 5 MB. The server verifies the storage path and object metadata, then returns short-lived signed read URLs to chat participants.

## Data structure

- `users/{uid}`: private account profile; the authenticated server returns limited matching fields for people search.
- `users/{uid}/chatPairs/{otherUid}`: private pair-to-chat index created by the server.
- `users/{uid}/devices/{deviceId}`: Expo push token, private to the server.
- `users/{uid}/presence/current`: focused-chat and app state, private to the server.
- `chats/{chatId}`: participant IDs, profile snapshots, last-message preview, and unread counters.
- `chats/{chatId}/messages/{messageId}`: sender, text or image path, server timestamp, and read receipts.

## Testing and checks

```sh
npm test
npx expo export --platform ios --output-dir .expo/export-check
```

From `Mobile_app_dev/chat-server/`, run `npm test` for server input validation tests. The iOS export checks that the Expo app bundles; live Firebase requests and push delivery also require the Firebase, server, EAS, and device credentials above.

## Known setup limits

- No Firebase or EAS credentials are included. Chat, uploads, and push delivery cannot run against a real project until the local environment and server credentials are configured.
- Remote push notifications require an EAS development or production build with valid APNs/FCM credentials; Expo Go is not sufficient.
- Images use one-hour signed URLs. Reopening a conversation refreshes these URLs from the server.
- The server and phone must be able to reach each other. A LAN URL is suitable for local testing; use HTTPS hosting for deployment.
