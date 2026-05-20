# Habit

A habit tracking app built with Expo (React Native). Create habits, build streaks, take on challenges, and stay accountable.

## Features

- **Create & track habits** — daily check-off or volume-based (e.g. drink water ×8/day)
- **Streak system** — consecutive day tracking with longest-streak records
- **Challenges** — 3, 7, 21, or 30-day challenges tied to any habit
- **Reward loop** — haptic feedback and animations on every check-off; celebration overlay when all habits are done
- **Stats** — weekly bar chart, 30-day heatmap, per-habit breakdown
- **Persistence** — all data saved locally via AsyncStorage
- **Daily notifications** — morning reminder + evening nudge via expo-notifications

## Screens

| Screen | Description |
|---|---|
| Onboarding | Name → first habit → first challenge |
| Today | Daily habit list with animated cards |
| Stats | Weekly chart, heatmap, streak breakdown |
| Challenges | Active and completed challenges |
| New Habit | Create a habit (daily or volume) |
| Habit Detail | Edit, view history, start a challenge |

## Stack

- [Expo](https://expo.dev) SDK 54 / React Native 0.81
- [Expo Router](https://expo.github.io/router) v6 — file-based navigation
- [expo-haptics](https://docs.expo.dev/versions/v54.0.0/sdk/haptics/) — haptic feedback
- [expo-notifications](https://docs.expo.dev/versions/v54.0.0/sdk/notifications/) — local scheduled notifications
- [expo-linear-gradient](https://docs.expo.dev/versions/v54.0.0/sdk/linear-gradient/) — UI polish
- [@react-native-async-storage/async-storage](https://react-native-async-storage.github.io/async-storage/) — persistence

## Getting Started

```bash
npm install
npm start
```

Scan the QR code with [Expo Go](https://expo.dev/go) on your phone, or press `i` / `a` for simulator.

## Sound

Drop `chime.mp3` and `celebrate.mp3` into `assets/sounds/` and follow the comments in [src/hooks/useSound.ts](src/hooks/useSound.ts) to enable audio feedback.

## Project Structure

```
app/                  # Expo Router screens
  (tabs)/             # Tab group (Today, Stats, Challenges)
  habit/              # Modal screens (new, [id])
  _layout.tsx         # Root Stack layout
  onboarding.tsx      # First-launch flow
src/
  store.tsx           # Global state (Context + useReducer + AsyncStorage)
  types.ts            # TypeScript types
  theme.ts            # Colors, spacing, radii
  hooks/              # useSound
  utils/              # date helpers, notifications
```
