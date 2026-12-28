# Contributing

## Develop

1. Clone this repository.
2. Run `npm ci`.
3. Run `npm run dev` to rebuild `main.js` while you edit.

To try a local build, copy `main.js`, `manifest.json`, and `styles.css` into `<vault>/.obsidian/plugins/search-fragments/`, then reload Obsidian.

## Test and lint

```
npm run lint
npx tsc --noEmit
npm run build
node --test
```

## Report bugs

Email [hello@searchfragments.com](mailto:hello@searchfragments.com) with the plugin version, Obsidian version, and steps to reproduce.

## License

MIT. See [LICENSE](LICENSE).
