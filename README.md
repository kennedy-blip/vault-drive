# Vault Drive

Offline-first personal file workspace built with Vue 3, Vite and plain JavaScript. The repository intentionally contains no TypeScript.

## Current implementation

- Responsive file workspace with grid/list views, search, starred filter and drag/drop upload.
- Files are stored locally as Blobs in IndexedDB and can be downloaded, renamed, starred or deleted.
- PWA shell caching for repeat visits.
- Password-encrypted `.vault` file export and restore using browser-native AES-GCM in `src/engines/cryptoMirror.js`.
- Automated encryption round-trip and wrong-passphrase tests (`npm test`).

## Important security and product boundaries

This initial build is a local-first foundation, **not yet a production cloud-storage service**. There is no cloud upload API, account system, remote sharing, file version history, team permissions, cross-device sync, or remote backup yet. Local browser storage can be cleared by the browser or user; keep independent backups of important files.

The encrypted-file prototype currently uses PBKDF2-SHA-256 + AES-256-GCM through Web Crypto. It exports a portable encrypted JSON container and can restore it when the correct passphrase is supplied. It does **not** implement the specified Argon2id + XChaCha20-Poly1305 + X25519 scheme, and the UI explicitly avoids claiming zero-knowledge cloud storage. Do not treat it as a completed security vault. The passphrase cannot be recovered, and the prototype has not undergone an independent security audit.

## Development

```sh
npm install
npm run dev
npm run build
```

## Vercel

Import this repository into Vercel with the Vite framework preset. Build command: `npm run build`; output directory: `dist`.

## Android

The current CI artifact is a debug-signed APK for testing, not a Play Store production release. A production release needs a protected signing key and release-signing configuration; never commit keystores or passwords to this repository.

The Capacitor configuration and Android build workflow are included. The GitHub Actions workflow generates the Capacitor Android project when needed, builds a debug-signed, installable APK with `assembleDebug`, and uploads it as the `vault-drive-android-debug-apk` artifact. It also uploads the Vite `dist/` output. The first successful Actions run is required before either artifact can be downloaded.

## Stack

Vue 3 + Vite + Pinia + ES modules. JavaScript only; Rust and Go components are not yet part of this initial foundation.
