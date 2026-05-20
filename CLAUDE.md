# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Important

Before writing any Expo or React Native code, consult the versioned docs at https://docs.expo.dev/versions/v54.0.0/ — Expo APIs change significantly between versions and the installed version is **54**.

## Commands

```bash
npm start          # Start Metro bundler + dev server (scan QR with Expo Go)
npm run ios        # Open in iOS simulator
npm run android    # Open in Android emulator
npm run web        # Open in browser
```

There is no lint or test setup in this project yet.

## Architecture

Single-screen app — all UI and logic lives in [App.tsx](App.tsx). The entry point is [index.ts](index.ts), which calls `registerRootComponent(App)`.

**State** is local `useState` only — no persistence layer, no navigation library. State resets on reload.

**Styling** uses `StyleSheet.create` with inline constants (`PURPLE`, `PURPLE_LIGHT`) defined at the bottom of `App.tsx`. All styles live in the same file as their component.

**Expo config** is in [app.json](app.json). New Architecture (`newArchEnabled: true`) and Android edge-to-edge are both enabled.

TypeScript strict mode is on (`tsconfig.json` extends `expo/tsconfig.base`).
