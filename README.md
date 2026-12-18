# LENOVO FARIS — Online Prototype

Starter project for an Android 9+ WebView client and a Node.js WebSocket match server.
This is an early playable-development scaffold, **not** a finished FC Mobile-quality game.
Online 11v11 currently means a 22-slot room with server-managed player positions, ball,
score, and basic actions. Bots fill empty slots for local testing.

## Requirements
- Android Studio with Android SDK 35 and JDK 17 to build locally, or GitHub Actions.
- Node.js 20+ to run the server locally.
- Internet access on the Android device (Three.js is loaded from jsDelivr).

## Android build
Open this repository in Android Studio and build `app` > `assembleDebug`, or use GitHub Actions:
Actions > Build Android APK > Run workflow. Download the `LENOVO-FARIS-debug` artifact.

## Server
Deploy `server/` to a Node host that supports persistent WebSockets. Set `PORT` as provided
by the host. The client connects to `wss://YOUR_HOST` (configure in `app/src/main/assets/game.js`).
`GET /health` should return JSON.

## Important
- Replace the demo server URL before deployment.
- Add authentication, persistence, matchmaking, rate limits, anti-cheat, reconnect handling,
  observability, and load/security testing before a public production launch.
- The included server is a prototype, not hardened production infrastructure.
