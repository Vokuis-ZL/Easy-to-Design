# Easy to Design (ETD)

[中文](README.md) | **English**

> [!WARNING]
> This project is a desktop application based on M3E. It is now deprecated and intended for learning and light use only. It is not recommended for full production use.

Easy to Design is a **Tauri desktop application** for building interfaces by dragging Material 3 style components, then exporting multi-platform code and design tokens in one click.

## Features

- Visual canvas editing: drag to place components, 4dp grid snapping, pages and links, undo and named snapshots
- Multi-platform export:
  - Android (Jetpack Compose)
  - iOS (SwiftUI)
  - WeChat Mini Program
  - React + TypeScript
  - Pure HTML/CSS single file
  - Flutter
- Design tokens: DTCG standard tokens plus a design guideline file for AI agents
- Themes and skins: 76 brand token sets, four visual languages (glass / clay / mui / wild)
- Four UI languages: Chinese / English / Japanese / Korean

## Tech stack

- Tauri 2 (Rust backend) + React 19 + Vite 7 + TypeScript (strict)
- Rust handles native capabilities (storage, file IO, clipboard, external links, window control); the canvas and business logic live in TypeScript

## Getting started

Requirements: Node.js, pnpm, a Rust toolchain, and the usual Tauri system dependencies for your platform.

```bash
pnpm install

pnpm dev            # frontend only, browser debugging
pnpm tauri dev      # run the desktop app
pnpm build:tauri    # build installers
```

## Common commands

```bash
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest run
pnpm verify         # CSS guards + g11n check + typecheck + lint + test
pnpm build          # typecheck + vite build
cd src-tauri && cargo test
```

## Project layout

```text
src-tauri/          Rust crate (boot sequence, atomic JSON store, commands)
src/lib/            domain logic: IR, exporters, tokens, skins, motion, fonts, settings
src/components/     UI components; Canvas is the editing core
src/ui/*.css        per-surface style overrides
src/locales/        Chinese / English / Japanese / Korean dictionaries
src/galaxy/         self-contained HTML assets
vendor/             external references and fonts, not part of the build
```

## Development notes

Read `DESIGN_RULES.md` before changing the UI (typography, surfaces, depth, radii, motion).
Architecture and invariants are described in `AGENTS.md`. Run `pnpm verify` before committing.

## License and notice

Third-party licenses and attributions are listed in `THIRD-PARTY-NOTICES.txt`.

Reminder: this project is deprecated. It is meant for learning and light use, and is not recommended for production environments.
