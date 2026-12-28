# Search Fragments

Cross-check Markdown notes and second-brain pages against every AI and primary source. Each point comes back **Found**, **Leads**, **Contradicted**, or **Not reachable**, with sources.

This plugin checks the active note, or Markdown notes changed since the last check, and writes a verdict block at the bottom of each checked note.

## Install

1. Open **Settings → Community plugins**.
2. Browse for **Search Fragments**, then install and enable it.

Until the community listing is published, install from a GitHub release:

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [release](https://github.com/Searchfragments/obsidian-search-fragments/releases).
2. Copy them into `<vault>/.obsidian/plugins/search-fragments/`.
3. Reload Obsidian and enable **Search Fragments** under Community plugins.

## Commands

- **Check this note** — checks the active Markdown file and inserts or updates a `<!-- search-fragments:start -->` … `<!-- search-fragments:end -->` verdict block at the bottom of the note.
- **Check changed notes** — checks Markdown notes modified since the last check. The last-check time is stored in the plugin `data.json`. The batch is capped by **Max notes per batch** (default 10). Notes over 100,000 characters are skipped, and a notice says so.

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

## Support

Questions: [hello@searchfragments.com](mailto:hello@searchfragments.com)

MIT licensed.
