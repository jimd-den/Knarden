# Knarden (Garden) Technology Stack

## Core Language
*   **TypeScript:** Used for all application code, ensuring type safety, self-documenting interfaces, and robust compile-time checks across domain entities, use cases, database schemas, and components.

## Frontend & Mobile Framework
*   **React Native & Expo (SDK 56):** Provides a universal native application framework for iOS and Android.
*   **Expo Router (v56):** Utilizes file-based routing to automatically map files in `src/app/` to application screens, supporting deep linking and typed routes.

## Storage and Persistence
*   **Expo SQLite:** Local SQL database driver for embedded native database access.
*   **Drizzle ORM:** TypeScript-first ORM providing type-safe query building, auto-generated migrations, and seamless SQLite schema syncing.

## State Management
*   **Zustand:** A lightweight, hook-based state management library to manage global UI state, session data, and local user progress with minimal boilerplate.

## Design and Assets
*   **Typography:** Google Fonts (*Inter*, *Fraunces*, and *Literata*) integrated via Expo Google Fonts to deliver the Literary Digital Garden design language.
*   **Custom React Native Stylesheets:** Plain styling API for component-level control without heavy utility frameworks.

## Testing and Quality
*   **Jest & Jest-Expo:** Preset for running unit and integration tests under Expo.
*   **ESLint:** Standard styling configurations (`eslint-config-expo`) to enforce code consistency.
