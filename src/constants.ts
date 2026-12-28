export const VERSION = '1.0.1'
export const CLIENT_NAME = 'search-fragments-obsidian'
export const USER_AGENT =
  'search-fragments-obsidian/1.0.1 (+https://github.com/Searchfragments/obsidian-search-fragments)'
export const DEFAULT_ENDPOINT = 'https://searchfragments.com/api/mcp'
export const PROTOCOL_VERSION = '2025-03-26'
export const PAGE = 25
export const MAX_NOTE_CHARS = 100_000
export const DEFAULT_MAX_NOTES = 10

export const LIMIT_NOTICE =
  'Search Fragments daily free limit reached; add an API key in settings or re-run tomorrow'
export const OVERSIZE_NOTICE =
  'This note is over the 100,000-character limit. Search Fragments reads at most 100,000 characters of a document.'
export const BLOCK_START = '<!-- search-fragments:start -->'
export const BLOCK_END = '<!-- search-fragments:end -->'
export const NOT_REACHABLE_NOTE =
  'Not reachable means this search reached nothing to continue from, not that it does not exist.'
export const NETWORK_DISCLOSURE =
  'Note text is sent to `searchfragments.com` for checking; document text is not stored in the logs.'

export const VERDICT_TAG: Record<string, string> = {
  Found: 'found',
  Leads: 'leads',
  Contradicted: 'contradicted',
  'Not reachable': 'not-reachable',
  'Not checked': 'not-checked',
}
