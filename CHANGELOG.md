# Changelog

All notable changes to Autorize are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.1] - 2026-12-18

### Fixed

- Requests with special characters in cookies are tested again.
- Request bodies with special characters are sent correctly.
- Special characters in requests show correctly.

## [1.3.0] - 2026-12-03

### Changed

- The interface uses the Caido design system, so colours, type and spacing match Caido and follow the active theme, including light mode.

## [1.1.0] - 2025-12-15

### Added

- An HTTPQL search bar.
- Bulk actions.

### Fixed

- Deduplication now includes the body hash.
- `Content-Length` adjustment.
- "Send to Autorize" from the Replay page.
