# German words in Ukrainian

Дах – das Dach. More than 1000 Ukrainian words said to come from German, each with its meaning and sources. Doubtful ones are marked, with the reason. [The site](https://halyph.github.io/german-words-in-ukrainian/) is in English, Ukrainian and German.

## Edit a word

Open a file in [`words/`](words) on GitHub, one file per topic, and press the pencil. The site has an edit link for each word. After you commit to `main`, a check looks for mistakes and the site updates itself in a few minutes. If there is a mistake, the site stays as it was and a red cross appears next to the commit: open it to see the file and the word.

Not the owner? Press the pencil anyway: GitHub makes your own copy and offers to send the change as a pull request. Or [open an issue](https://github.com/halyph/german-words-in-ukrainian/issues).

A word looks like this:

```yaml
- uk: ґанок
  de: der Gang
  meaning: {en: porch, de: "die Vortreppe, die Veranda"}
  german_meaning: {en: "corridor, walk", uk: "коридор, хід"}
  examples:
    - uk: Вечорами ми сидимо на *ґанку*.
      de: Abends sitzen wir auf der Veranda.
    - de: Das Bad ist am Ende des *Gangs*.
      uk: Ванна кімната в кінці коридору.
  status: confirmed
  route: {via: [Polish]}
  sources:
    - id: esum
      url: https://goroh.pp.ua/Етимологія/ґанок
      says: запозичення з польської мови
    - id: lutsenko-2024
  note: Any text you like.
```

The fields, in the order they are written:

| Field | Needed | What it holds |
|---|---|---|
| `uk` | yes | The Ukrainian word, in small letters and without a stress mark. Two forms of it with a comma, `"крейцер, ґрейцар"`, an ending in brackets, `стосувати(ся)` |
| `de` | yes | The German word: a noun with its article, `das Dach`, any other word in small letters, `reiben`. Two words as `"wägen, wiegen"` or `die Bank + das Bett` |
| `meaning` | yes | The meaning of the Ukrainian word. `en` always, `de` when the German word means something else |
| `standard` | no | The standard Ukrainian word, for a regional one |
| `german_meaning` | when it differs | What the German word means, in `en` and `uk` |
| `examples` | no | Short sentences in `uk` and `de`, with the word between stars, in the form the sentence needs. When the German word means something else, one example for each meaning. A quote also has its `source` |
| `status` | yes | `confirmed` or `unreliable`. Confirmed needs a source marked reliable |
| `reason` | when unreliable | `other-origin`, `related-word`, `older-loan`, `german-or-other`, `sources-disagree` or `weak-source` |
| `route` | no | Languages it came through and the oldest known one, `{via: [Polish], root: Latin}`. The names allowed are `ORIGINS` in [`scripts/data.mjs`](scripts/data.mjs) |
| `sources` | yes | Ids from [`sources.yaml`](sources.yaml). A link to the page goes in `url`, and what the page says in `says`. A link to the dictionary ЕСУМ is `https://goroh.pp.ua/Етимологія/` and the word |
| `note` | no | One text, or one for each language: `{en: ..., uk: ..., de: ...}` |

Put a text in quotes if it has a comma, a colon or `#`, or starts with a star, like `"*Дахи* старі."`. Topics are in [`topics.yaml`](topics.yaml): a new topic needs a line there and a file in `words/`. A new source goes into [`sources.yaml`](sources.yaml) first: copy an existing entry.

## What the check refuses

The check reads every word before the site is built, and names the file, the line and the mistake.

- A word that is already there, also as one of two forms, with a capital, or with a hyphen, space or apostrophe more or less.
- A letter of another alphabet that looks the same, such as a Latin `i` in `камін`, and signs nobody sees. The message names the letter.
- A German word without its article, an unknown or misspelled field, fields in another order, a text cut short by `#`, a text that is far too long.
- A dictionary link to the page of another word, a quote without its link, a source that is there twice, a confirmed word without a reliable source.
- An emptied file. More than 20 words gone in one change stops the site from updating.

Two rules have exceptions, which are lists at the top of [`scripts/data.mjs`](scripts/data.mjs): `UNUSUAL_GERMAN` for a German word that is right although it looks odd, and `OTHER_PAGE` for a word that the dictionary explains on the page of another word.

On GitHub, the summary of each run lists the words that a change adds, removes and changes, and the added words that resemble one already there.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm run check      # only the mistakes in the words, in a second
npm run changes    # what your change adds, removes and changes, compared with main
npm run quotes     # compares the dictionary quotes with the dictionary's pages; slow the first time, needs the internet
npm start          # check, build and serve at http://localhost:4000, restart after a change
npm test
```

## How it works

- `scripts/data.mjs` reads and checks the YAML files. `scripts/build.mjs` writes the site and the CSV download to `dist/`.
- `scripts/check.mjs`, `scripts/changes.mjs` and `scripts/quotes.mjs` are the three commands above.
- `site/` is the page: plain JavaScript and CSS, no framework. It loads all words once and searches in the browser.
- `site/texts.js` holds every text of the page in three languages.
- `.github/workflows/site.yml` checks and publishes the site. It also holds the token of Cloudflare Web Analytics, which counts visits without cookies.

## License

© 2026 [Orest Ivasiv](https://halyph.github.io). [MIT](LICENSE), for the code and the word list. Short quotes from dictionaries and studies belong to their authors. The fonts Fira Sans and Roboto Condensed have the SIL Open Font License.
