# Changelog

## 1.0.1

- Use Obsidian `requestUrl` for Search Fragments network calls. Tests inject their own transport.
- Type JSON-RPC, MCP, and `scan_document` responses with explicit interfaces and runtime guards.
- Narrow caught errors with `unknown` and `instanceof Error`.
- Remove an unnecessary `\[` escape in the Markdown link regex.
- Add `getSettingDefinitions()` for Obsidian 1.13+ settings search, and keep `display()` for Obsidian 1.4.0+.
- Document that **Check changed notes** lists vault Markdown files with `vault.getMarkdownFiles` and sends only changed notes, up to the batch cap.
- Publish GitHub artifact attestations for `main.js`, `manifest.json`, and `styles.css`.
- Add `CONTRIBUTING.md`.
- Drop the outdated GitHub-release install notes now that the community listing is live.

## 1.0.0

- First community release: **Check this note** and **Check changed notes**, with Found, Leads, Contradicted, or Not reachable verdicts and web sources.
