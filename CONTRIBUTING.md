# Contributing

Thanks for your interest in IRON COACH.

## Before changing code

- Read `docs/ARCHITECTURE.md` and `COACH_ENGINE.md`.
- Keep the core coaching engine deterministic and offline-capable.
- Avoid adding cloud dependencies to core workout logging.
- Do not silently change the local storage schema; include a migration and backup strategy.
- Treat pain-related behavior conservatively.

## Pull request checklist

- Explain the user problem and intended behavior.
- Add or update tests for engine and UI behavior.
- Run `npm test` and syntax checks.
- Update documentation and `CHANGELOG.md`.
- Do not include personal training exports, credentials, signing keys, build caches or `node_modules`.
