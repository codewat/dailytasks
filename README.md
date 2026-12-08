# DailyTasks

A mobile-first Expo / React Native app for daily routines, checklists, alarms & reminders, multi-day calendar scheduling, and workout sets with an automatic rest timer.

## Features

- **Daily Task List & Highlight Flow**: Tap any task to highlight/focus it, preview its sub-items inline, and tap **Done** to complete it and automatically advance focus to the next task.
- **Rich Task Details & Checklists**: Attach notes and checkable sub-items to any task (e.g., ingredients/meals to cook inside *Prepare Breakfast*) with per-date completion tracking.
- **Alarms & Native Reminders**: Schedule local notifications (`expo-notifications`) for one-time dates, every day, or specific weekdays, plus an in-app ringing modal with 5-minute snooze and quick focus.
- **Calendar & Multi-Day View**: Browse any past or future day with a 7-day quick strip and full month calendar with completion indicators.
- **Flexible Scheduling**: Configure tasks for **Every Day**, **Specific Weekdays** (e.g., Mon/Wed/Fri), or a **Specific Date**.
- **Workout Sets & Rest Timer**: Add exercises with sets, reps/duration, and rest durations. Completing a set automatically launches a live floating countdown rest timer with `-15s` / `+15s`, pause/resume, haptics, and background completion alerts.
- **Local-First Offline Storage**: All tasks and daily completion history are persisted locally via `AsyncStorage` with no login required.

## Getting Started

```bash
npm install
npx expo start
```

- Press `i` for iOS Simulator, `a` for Android Emulator, or scan the QR code with Expo Go.
- Run `npx expo start --web` to preview in a browser.
- For full native alarm behavior on physical devices, build a development build with `npx expo run:ios` or `npx expo run:android` (or EAS Build).

## Verification Commands

```bash
npx tsc --noEmit
npx expo lint
```
