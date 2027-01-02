# Search Fragments

[![GitHub stars](https://img.shields.io/github/stars/Searchfragments/obsidian-search-fragments?style=social)](https://github.com/Searchfragments/obsidian-search-fragments/stargazers) [![Free at searchfragments.com](https://img.shields.io/badge/free-searchfragments.com-2f6fed)](https://searchfragments.com)

Cross-check Markdown notes and second-brain pages against every AI and primary source. Each point comes back **Found**, **Leads**, **Contradicted**, or **Not reachable**, with sources.

This plugin checks the active note, or Markdown notes changed since the last check, and writes a verdict block at the bottom of each checked note.

## Install

1. Open **Settings → Community plugins**.
2. Browse for **Search Fragments**, then install and enable it.

## Commands

- **Check this note** — checks the active Markdown file and inserts or updates a `<!-- search-fragments:start -->` … `<!-- search-fragments:end -->` verdict block at the bottom of the note.
- **Check changed notes** — lists vault Markdown files (`vault.getMarkdownFiles`) to find notes modified since the last check. Only changed notes are sent to `searchfragments.com`, up to the configured batch cap. The last-check time is stored in the plugin `data.json`. The batch is capped by **Max notes per batch** (default 10). Notes over 100,000 characters are skipped, and a notice says so.

Each checked point is tagged `#search-fragments` plus `#found`, `#leads`, `#contradicted`, `#not-reachable`, or `#not-checked`, and lists original web source URLs.

Unsourced points stay on the page and are marked **Not reachable**. Not reachable means this search reached nothing to continue from, not that it does not exist.

## Settings

- **API key** — optional. Sent as `Authorization: Bearer` when set. Without it, the free daily limit applies.
- **Endpoint URL** — default `https://searchfragments.com/api/mcp`.
- **Max notes per batch** — default `10`.

If a check hits HTTP 429 or the daily cap, Obsidian shows:

> Search Fragments daily free limit reached; add an API key in settings or re-run tomorrow

The check then stops.

## Privacy

Note text is sent to `searchfragments.com` for checking; document text is not stored in the logs. This plugin includes no tracking or analytics.

**Check changed notes** lists vault files with `vault.getMarkdownFiles` to find notes changed since the last check. Only changed notes are sent, up to the batch cap.

If Search Fragments saves you a search, a ⭐ on this repo helps other people find it.

## Support

Questions: [hello@searchfragments.com](mailto:hello@searchfragments.com)

MIT licensed.
