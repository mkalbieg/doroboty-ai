# Prototype data boundary

This static frontend has no trusted server or real authentication. Role-specific UI and local transition checks organize the scenario; anyone using the browser can inspect all stored data. Use synthetic data only.

No API keys, credentials, real CVs or private material belong in frontend source, JSON, localStorage or exports. Exports include private-in-the-UI source/recruiter notes.

Render imported text through React text nodes, validate imports with shared Zod schemas, reject unsupported versions, duplicate IDs, broken references and oversized files. Never overwrite an unreadable save automatically.

The error recovery screen keeps a local register of content-free error codes (`doroboty.errors.v1`, newest 20: code, error type, route path without query, time). Never add the error message, stack text or application data to it; they can contain private free text. It stays in this browser and is not part of the scenario export.
