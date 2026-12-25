# German words in Ukrainian

Дах – das Dach. About 700 Ukrainian words said to come from German, each with its meaning and sources. Doubtful ones are marked, with the reason. [The site](https://halyph.github.io/german-words-in-ukrainian/) is in English, Ukrainian and German.

## Edit a word

Open a file in [`words/`](words) on GitHub, one file per topic, and press the pencil. The site has an edit link for each word. After you commit to `main`, a check looks for mistakes and the site updates itself in a few minutes. If there is a mistake, the site stays as it was and a red cross appears next to the commit: open it to see the file and the word.

Not the owner? Press the pencil anyway: GitHub makes your own copy and offers to send the change as a pull request. Or [open an issue](https://github.com/halyph/german-words-in-ukrainian/issues).

A word looks like this:

```yaml
- uk: ґанок
  de: der Gang
  meaning: {en: porch, de: "die Vortreppe, die Veranda"}
  german_meaning: {en: "corridor, walk", uk: "коридор, хід"}
  status: confirmed
  route: {via: [Polish]}
  examples:
    - uk: Вечорами ми сидимо на *ґанку*.
      de: Abends sitzen wir auf der Veranda.
    - de: Das Bad ist am Ende des *Gangs*.
      uk: Ванна кімната в кінці коридору.
  note: Any text you like.
  sources:
    - id: esum
      url: https://goroh.pp.ua/Етимологія/ґанок
      says: запозичення з польської мови
    - id: lutsenko-2024
```

| Field | Needed | What it holds |
|---|---|---|
| `uk`, `de` | yes | The Ukrainian word, without a stress mark, or two forms of it with a comma, `"крейцер, ґрейцар"`, and the German word with its article |
| `meaning` | yes | The meaning of the Ukrainian word. `en` always, `de` when the German word means something else |
| `german_meaning` | when it differs | What the German word means, in `en` and `uk` |
| `standard` | no | The standard Ukrainian word, for a regional one |
| `status` | yes | `confirmed` or `unreliable`. Confirmed needs a source marked reliable |
| `reason` | when unreliable | `other-origin`, `related-word`, `older-loan`, `sources-disagree` or `weak-source` |
| `route` | no | Languages it came through and the oldest known one, `{via: [Polish], root: Latin}`. The names allowed are `ORIGINS` in [`scripts/data.mjs`](scripts/data.mjs) |
| `examples` | no | Short sentences in `uk` and `de`, with the word between stars, in the form the sentence needs. When the German word means something else, one example for each meaning. A quote also has its `source` |
| `note` | no | One text, or one for each language: `{en: ..., uk: ..., de: ...}` |
| `sources` | yes | Ids from [`sources.yaml`](sources.yaml), with a link and a quote if there is one |

Put a text in quotes if it has a comma, a colon or `#`, or starts with a star, like `"*Дахи* старі."`. Topics are in [`topics.yaml`](topics.yaml): a new topic needs a line there and a file in `words/`. A new source goes into [`sources.yaml`](sources.yaml) first: copy an existing entry.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm start    # check, build and serve at http://localhost:4000, restart after a change
npm test
```

## How it works

- `scripts/data.mjs` reads and checks the YAML files. `scripts/build.mjs` writes the site and the CSV download to `dist/`.
- `site/` is the page: plain JavaScript and CSS, no framework. It loads all words once and searches in the browser.
- `site/texts.js` holds every text of the page in three languages.
- `.github/workflows/site.yml` checks and publishes the site. It also holds the token of Cloudflare Web Analytics, which counts visits without cookies.

## License

© 2026 [Orest Ivasiv](https://halyph.github.io). [MIT](LICENSE), for the code and the word list. Short quotes from dictionaries and studies belong to their authors. The fonts Fira Sans and Roboto Condensed have the SIL Open Font License.
