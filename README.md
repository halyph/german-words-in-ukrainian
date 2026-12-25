# German words in Ukrainian

Дах – das Dach. Ukrainian words that came from German, with their sources. The site is in English, Ukrainian and German.

**[Open the site](https://halyph.github.io/german-words-in-ukrainian/)**

## Edit a word

Open a file in [`words/`](words) on GitHub, one file per topic, and press the pencil. The site has an edit link for each word. After you commit to `main`, a check looks for mistakes and the site updates itself in a few minutes. If there is a mistake, the site stays as it was and the check names the file and the line.

```yaml
- uk: ґанок
  de: der Gang
  meaning: {en: porch, de: "die Vortreppe, die Veranda"}
  german_meaning: {en: "corridor, walk", uk: "коридор, хід"}
  status: confirmed
  route: {via: [Polish]}
  note: Any text you like.
  sources:
    - id: esum
      url: https://goroh.pp.ua/Етимологія/ґанок
      says: запозичення з польської мови
    - id: lutsenko-2024
```

| Field | Needed | What it holds |
|---|---|---|
| `uk`, `de` | yes | The Ukrainian word and the German word with its article |
| `meaning` | yes | The meaning of the Ukrainian word. `en` always, `de` when the German word means something else |
| `german_meaning` | when it differs | What the German word means, in `en` and `uk` |
| `standard` | no | The standard Ukrainian word, for a regional one |
| `status` | yes | `confirmed` or `unreliable`. Confirmed needs a source marked reliable |
| `reason` | when unreliable | `other-origin`, `related-word`, `older-loan`, `sources-disagree` or `weak-source` |
| `route` | no | Languages it came through (`via`) and the oldest known one (`root`) |
| `note` | no | One text, or one for each language: `{en: ..., uk: ..., de: ...}` |
| `sources` | yes | Ids from [`sources.yaml`](sources.yaml), with a link and a quote if there is one |

Put a text that has a comma, a colon or `#` in quotes. Topics are in [`topics.yaml`](topics.yaml): a new topic needs a line there and a file in `words/`.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm start    # check the words, build, open http://localhost:4000
npm test
```

## How it works

- `scripts/data.mjs` reads and checks the YAML files. `scripts/build.mjs` writes the site and the CSV download to `dist/`.
- `site/` is the page: plain JavaScript and CSS, no framework. It loads all words once and searches in the browser.
- `site/texts.js` holds every text of the page in three languages.
- `site/style.css` holds both looks, the town sign and the departure board.
- Cloudflare Web Analytics counts visits on the published site only, without cookies. Its token is in `.github/workflows/site.yml`.
- `.github/workflows/site.yml` checks every change and publishes `main` to GitHub Pages.

## License

© 2026 [Orest Ivasiv](https://halyph.github.io). [MIT](LICENSE), for the code and the word list. Short quotes from dictionaries and studies belong to their authors. The fonts Fira Sans and Roboto Condensed have the SIL Open Font License.
