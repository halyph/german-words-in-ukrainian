// Reads the YAML files and checks them. Used by the check, the build and the tests.
import { readFileSync, readdirSync } from "node:fs";
import { LineCounter, parseDocument, visit } from "yaml";
import { forms, plain } from "../site/search.js";

export const LANGUAGES = ["en", "uk", "de"];
export const REASONS = ["other-origin", "related-word", "older-loan", "german-or-other", "sources-disagree", "weak-source"];
export const ORIGINS = ["Polish", "Russian", "Czech", "Slovak", "Hungarian", "French", "Italian", "Latin", "Greek", "Arabic", "English", "Dutch", "Spanish", "Turkic", "Gothic", "Persian", "Slavic"];
export const SOURCE_TYPES = ["dictionary", "study", "article", "blog"];
/** The fields of a word, in the order they are written. */
export const FIELDS = ["uk", "de", "meaning", "standard", "german_meaning", "examples", "status", "reason", "route", "sources", "note"];
/** German words that are right, although they do not look like "das Dach" or "reiben". */
export const UNUSUAL_GERMAN = ["Gummi-", "Karl (der Große)"];
/** Words that the dictionary ЕСУМ explains on the page of another word. */
export const OTHER_PAGE = { лицар: "рицар" };
export const DICTIONARY = "https://goroh.pp.ua/Етимологія/";
/** The longest text a field may hold. Longer is a slip of the hand, such as two words glued together. */
const LIMITS = { uk: 40, de: 40, standard: 40, meaning: 80, german_meaning: 80, examples: 160 };
const LONGEST = 300;

const root = new URL("..", import.meta.url);
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isGroup = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const list = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);
const only = (group, allowed) => Object.keys(group).filter((field) => !allowed.includes(field));
const twice = (items) => [...new Set(items.filter((item, index) => items.indexOf(item) !== index))];
const sign = (letter) => `"${letter}" (U+${letter.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")})`;
const address = (value) => { try { return new URL(value); } catch { return null; } };
const isLink = (value) => isText(value) && /^https?:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/.test(value) && address(value) !== null;
const isId = (value) => typeof value === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);

/** Capitals, stress marks, spaces and the kind of apostrophe do not make a new word. ґ and г do: ґрати, грати. */
const sameWord = (text) => text.trim().replace(/\s+/g, " ").toLowerCase().replace(/\u0301/g, "").replace(/[’ʼ`]/g, "'");
const formsOf = (text) => [...new Set(forms(text).map(sameWord).filter(Boolean))];
/** A hyphen, a space or an apostrophe more or less does not make a new word either: штрейк-брехер, мята. */
const loosely = (form) => form.replace(/[ '-]/g, "");

// A Ukrainian word: small letters, with ' or - inside. Several words with one space, forms with ", ", an ending as (ся).
const LETTERS = "[а-щьюяґєії]+";
const WORD = `${LETTERS}(?:['-]${LETTERS})*`;
const FORM = `${WORD}(?: ${WORD})*(?:\\(${LETTERS}\\))?`;
const UKRAINIAN = new RegExp(`^${FORM}(?:, ${FORM})*$`);
const NOT_UKRAINIAN = /[^а-щьюяґєії',() -]/u;
// A German word: a noun with its article, "das Dach", or a word in small letters, "reiben".
const SMALL = "[a-zäöüß]+";
const NOUN = `[A-ZÄÖÜ]${SMALL}(?:-[A-ZÄÖÜ]${SMALL})*`;
const GERMAN = new RegExp(`^(?:(?:der|die|das) (?:${SMALL} )*${NOUN}|(?:sich )?${SMALL})$`);
const CYRILLIC = /\p{Script=Cyrillic}/u;
const LATIN = /\p{Script=Latin}/u;

/** What is wrong with a text, whatever field it is in. */
function textMistakes(text, limit = LONGEST, quote = false) {
  const found = [];
  if (text !== text.normalize("NFC")) found.push("has a letter made of two signs, type it again");
  if (text !== text.trim()) found.push("starts or ends with a space");
  if (/ {2}/.test(text)) found.push("has two spaces in a row");
  const hidden = /[\p{C}\p{Zl}\p{Zp}]|(?! )\p{Zs}/u.exec(text);
  if (hidden) found.push(/[\r\n]/.test(hidden[0]) ? "has a line break" : `has an invisible sign or an unusual space, U+${hidden[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  // "камiн" with a Latin i looks right and is never found. A quote stays as the dictionary prints it: псл. kotьlъ.
  for (const [word] of quote ? [] : text.matchAll(/[\p{L}\u0300-\u036f]+/gu)) {
    if (!CYRILLIC.test(word) || !LATIN.test(word)) continue;
    const letters = [...word].filter((letter) => /\p{L}/u.test(letter));
    const cyrillic = letters.filter((letter) => CYRILLIC.test(letter));
    const odd = cyrillic.length * 2 > letters.length ? letters.filter((letter) => LATIN.test(letter)) : cyrillic;
    found.push(`"${word}" mixes Latin and Ukrainian letters, see ${[...new Set(odd)].map(sign).join(", ")}`);
  }
  if (text.length > limit) found.push(`is longer than ${limit} signs`);
  return found;
}

/** Every text in a value, with the name of its place: meaning.en, sources.says. */
function* textsIn(value, place = "") {
  if (typeof value === "string") yield [place, value];
  else if (Array.isArray(value)) for (const item of value) yield* textsIn(item, place);
  else if (isGroup(value)) for (const [field, inner] of Object.entries(value)) yield* textsIn(inner, place ? `${place}.${field}` : field);
}
const allTextMistakes = (value, limits = {}) => [...textsIn(value)].flatMap(([place, text]) => textMistakes(text, limits[place.split(".")[0]], place === "sources.says").map((mistake) => `"${place}" ${mistake}: "${text.length > 60 ? `${text.slice(0, 60)}…` : text}"`));

/** A text in one language has no letters of the other alphabet. */
const wrongLetters = (text, field, language) => {
  const [letter] = (language === "uk" ? LATIN : CYRILLIC).exec(text) ?? [];
  return letter ? [`"${field}" has the ${language === "uk" ? "Latin" : "Ukrainian"} letter ${sign(letter)}, but it is ${{ uk: "Ukrainian", de: "German", en: "English" }[language]}`] : [];
};

/** The mistakes in the Ukrainian word itself. */
function ukrainianMistakes(uk) {
  if (uk.includes("\u0301")) return [`"uk" must be without a stress mark`];
  if (uk !== uk.toLowerCase()) return [`"uk" must be in small letters`];
  const [letter] = NOT_UKRAINIAN.exec(uk.normalize("NFC")) ?? [];
  if (letter) return [`"uk" may only have Ukrainian letters, but has ${letter.trim() && !/\p{C}/u.test(letter) ? sign(letter) : `an invisible sign, U+${letter.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`}`];
  if (!UKRAINIAN.test(uk)) return [`"uk" must look like "дах", like "крейцер, ґрейцар" or like "стосувати(ся)"`];
  return [];
}

/** The mistakes in the German word. Two words are written "wägen, wiegen" or "die Bank + das Bett". */
function germanMistakes(de) {
  if (UNUSUAL_GERMAN.includes(de)) return [];
  const mistakes = wrongLetters(de, "de", "de");
  if (!mistakes.length && !de.split(/, | \+ /).every((part) => GERMAN.test(part))) mistakes.push(`"de" must be a noun with its article, "das Dach", or a word in small letters, "reiben". A word that is right anyway goes into UNUSUAL_GERMAN in scripts/data.mjs`);
  return mistakes;
}

/** A form of a word keeps the consonants it starts with, or its first vowel: Dach, Dächer; reiben, gerieben; піст, посту. */
const startsLike = (marked, entry) => entry.split(/[,+(]/).some((one) => {
  const [start] = /^([^aeiouyаеєиіїоуюя]+|.)/.exec(plain(one).replace(/^(der|die|das) /, "")) ?? [];
  return start !== undefined && (plain(marked).startsWith(start) || plain(marked).startsWith(`ge${start}`));
});

/** The mistakes in the example sentences of one word. */
function exampleMistakes(word) {
  if (word.examples === undefined) return [];
  if (!Array.isArray(word.examples) || !word.examples.length) return [`"examples" must be a list, each example has "uk" and "de"`];
  const mistakes = [];
  const marked = new Set();
  for (const example of word.examples) {
    if (!isGroup(example) || !isText(example.uk) || !isText(example.de)) { mistakes.push(`an example needs both "uk" and "de"`); continue; }
    for (const field of only(example, ["uk", "de", "source"])) mistakes.push(`unknown field "${field}" in an example`);
    if (example.source !== undefined && !isText(example.source)) mistakes.push(`"source" of an example must be a text`);
    for (const language of ["uk", "de"]) {
      const text = example[language];
      mistakes.push(...wrongLetters(text, `examples.${language}`, language));
      if (text.includes("\u0301")) mistakes.push(`"${text}" must be without stress marks`);
      if (!text.includes("*")) continue;
      const [, one] = /^[^*]*(?<!\p{L})\*([^*\s]+)\*(?!\p{L})[^*]*$/u.exec(text) ?? [];
      if (!one) mistakes.push(`"${text}" must have one whole word between two stars`);
      else if (isText(word[language]) && !startsLike(one, word[language])) mistakes.push(`"${one}" does not look like a form of "${word[language]}"`);
      if (language === "uk" || !example.uk.includes("*")) marked.add(language);
    }
    if (!example.uk.includes("*") && !example.de.includes("*")) mistakes.push(`"${example.uk}" has no word between stars`);
    else if (!example.uk.includes("*") && !word.german_meaning) mistakes.push(`"${example.uk}" needs the Ukrainian word between stars, because both words mean the same`);
  }
  if (!marked.has("uk")) mistakes.push(`no example shows the Ukrainian word between stars`);
  if (word.german_meaning && !marked.has("de")) mistakes.push(`the German word means something else, so it needs an example of its own, with only the German word between stars`);
  return mistakes;
}

/** The mistakes in the meanings of one word. */
function meaningMistakes(word) {
  const mistakes = [];
  if (!isText(word.meaning?.en)) mistakes.push(`"meaning" needs "en"`);
  for (const [field, languages] of [["meaning", ["en", "de"]], ["german_meaning", ["en", "uk"]]]) {
    if (word[field] === undefined) continue;
    if (!isGroup(word[field])) { mistakes.push(`"${field}" must look like {en: roof}`); continue; }
    for (const [language, text] of Object.entries(word[field])) {
      if (!languages.includes(language)) mistakes.push(`"${field}" has "${languages.join('" and "')}", not "${language}"`);
      else if (!isText(text)) mistakes.push(`"${field}" has a mistake at "${language}"`);
      else mistakes.push(...wrongLetters(text, `${field}.${language}`, language));
    }
  }
  if (isGroup(word.german_meaning)) {
    if (!isText(word.meaning?.de)) mistakes.push(`"meaning" needs "de", because the German word means something else`);
    for (const language of ["en", "uk"]) if (!isText(word.german_meaning[language])) mistakes.push(`"german_meaning" needs "${language}"`);
    if (isText(word.meaning?.en) && isText(word.german_meaning.en) && sameWord(word.meaning.en) === sameWord(word.german_meaning.en)) mistakes.push(`"german_meaning" says the same as "meaning", so it is not needed`);
  }
  return mistakes;
}

/** The mistakes in the way a word came into Ukrainian. */
function routeMistakes({ route }) {
  if (route === undefined) return [];
  const shape = [`"route" must look like {via: [Polish], root: Latin}`];
  if (!isGroup(route) || !Object.keys(route).length || only(route, ["via", "root"]).length) return shape;
  if (route.via !== undefined && !(Array.isArray(route.via) && route.via.length)) return shape;
  if (route.root !== undefined && typeof route.root !== "string") return shape;
  const languages = [...(route.via ?? []), ...list(route.root)];
  const mistakes = languages.filter((language) => !ORIGINS.includes(language)).map((language) => `unknown language "${language}" in "route"`);
  for (const language of twice(languages)) mistakes.push(`"${language}" is twice in "route"`);
  return mistakes;
}

/** The mistakes in the sources of one word. Without a good sources file every word would look wrong. */
function sourceMistakes(word, sources, sourcesKnown) {
  const cited = word.sources ?? [];
  if (!cited.length) return [`"sources" is missing`];
  const mistakes = [];
  for (const source of cited) {
    if (!isGroup(source) || !isText(source.id)) { mistakes.push(`a source must be an id from sources.yaml, or look like {id: esum, url: ..., says: ...}`); continue; }
    const { id, url, says } = source;
    for (const field of only(source, ["id", "url", "says"])) mistakes.push(`unknown field "${field}" in the source ${id}`);
    if (sourcesKnown && !Object.hasOwn(sources, id)) mistakes.push(`source "${id}" is not in sources.yaml`);
    if (url !== undefined && !isLink(url)) mistakes.push(`the "url" of ${id} must be a link that starts with http`);
    else if (url !== undefined && sourcesKnown && isLink(sources[id]?.url) && address(url).host !== address(sources[id].url).host) mistakes.push(`the "url" of ${id} must be a page of ${address(sources[id].url).host}`);
    if (says !== undefined && !(isText(says) && /\p{L}{3}/u.test(says))) mistakes.push(`"says" of ${id} must be a text`);
    else if (says !== undefined && url === undefined) mistakes.push(`"says" of ${id} needs the "url" of the page that says it`);
    // A link to the page of another word is the usual slip when an entry is copied.
    if (id === "esum" && isLink(url) && isText(word.uk)) {
      const page = decodeURI(url).normalize("NFC");
      const entries = [...formsOf(word.uk), OTHER_PAGE[word.uk]];
      if (!page.startsWith(DICTIONARY) || !entries.includes(sameWord(page.slice(DICTIONARY.length)))) mistakes.push(`the "url" of esum must be ${DICTIONARY}${formsOf(word.uk)[0]}. If the dictionary explains the word on another page, add it to OTHER_PAGE in scripts/data.mjs`);
    }
  }
  for (const id of twice(cited.map((source) => source?.id).filter(isText))) mistakes.push(`source "${id}" is there twice`);
  if (sourcesKnown && word.status === "confirmed" && !cited.some((source) => sources[source?.id]?.reliable === true)) mistakes.push("a confirmed word needs a source marked reliable");
  return mistakes;
}

/** Reads one YAML text. Lines are the line numbers of the items of a list, or of the names in a group. */
export function read(source, file) {
  const problems = [];
  // Some editors put this sign at the start of a file. YAML then reads the first word wrongly.
  const text = source.replace(/^\ufeff/, "");
  if (text !== source) problems.push({ file, line: 1, text: "the file starts with an invisible sign (a byte-order mark). Save it as plain UTF-8" });
  const lineCounter = new LineCounter();
  const document = parseDocument(text, { lineCounter });
  problems.push(...document.errors.map((error) => ({
    file,
    line: error.linePos?.[0].line ?? 1,
    text: `this is not valid YAML. ${error.message.split("\n")[0]}`,
  })));
  // YAML gives a star at the start of a text its own meaning.
  visit(document, { Alias: (_, { source: name, range }) => { problems.push({ file, line: lineCounter.linePos(range[0]).line, text: `put the text that starts with a star in quotes: "*${name}"` }); } });
  // And it drops what follows " #", so "see issue #5" would become "see issue".
  text.split("\n").forEach((line, index) => {
    if (!/^\s*#/.test(line) && /\s#/.test(line.replace(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'/g, '""'))) problems.push({ file, line: index + 1, text: `the text after "#" would be lost. Put the whole text in quotes` });
  });
  const lineOf = (node) => (node?.range ? lineCounter.linePos(node.range[0]).line : 1);
  const items = document.contents?.items ?? [];
  const lines = items.map((item) => lineOf(item?.key ?? item));
  const names = Object.fromEntries(items.filter((item) => item?.key).map((item) => [String(item.key.value ?? item.key), lineOf(item.key)]));
  return { value: problems.length ? null : document.toJS(), lines, names, problems };
}

/** Turns the texts of one topic file into words. A source may be written as just its id. */
export function wordsFrom(text, topic) {
  const file = `words/${topic}.yaml`;
  const { value, lines, problems } = read(text, file);
  if (value != null && !Array.isArray(value)) problems.push({ file, line: 1, text: `the file must be a list, each word starts with "- uk:"` });
  const words = (Array.isArray(value) ? value : []).map((word, index) => {
    // The site adds these two itself.
    for (const field of isGroup(word) ? ["topic", "line"].filter((name) => name in word) : []) problems.push({ file, line: lines[index], text: `${isText(word.uk) ? word.uk : "?"}: unknown field "${field}"` });
    return {
      ...(isGroup(word) ? word : {}),
      ...(isGroup(word) && word.sources !== undefined && { sources: list(word.sources).map((source) => (isText(source) ? { id: source } : source)) }),
      topic,
      line: lines[index],
    };
  });
  return { words, problems };
}

const disk = {
  open: (file) => readFileSync(new URL(file, root), "utf8"),
  files: () => readdirSync(new URL("words/", root)).filter((file) => !file.startsWith(".")),
};

/** Reads everything. "from" can read another version of the files, such as the one on main. */
export function load(from = disk) {
  const topics = read(from.open("topics.yaml"), "topics.yaml");
  const sources = read(from.open("sources.yaml"), "sources.yaml");
  const problems = [...topics.problems, ...sources.problems];
  const say = (file, line, text) => problems.push({ file, line, text });
  if (!topics.problems.length && !(Array.isArray(topics.value) && topics.value.length)) say("topics.yaml", 1, "the file must be a list of topics, and has none");
  if (!sources.problems.length && !(isGroup(sources.value) && Object.keys(sources.value).length)) say("sources.yaml", 1, "the file must hold the sources by their id, and has none");
  const topicList = list(topics.value).map((topic, index) => ({ topic, line: topics.lines[index] }));
  for (const { topic, line } of topicList) if (!isGroup(topic) || !isId(topic.id)) say("topics.yaml", line, `a topic needs an "id" in small Latin letters, such as "home"`);
  const known = topicList.filter(({ topic }) => isGroup(topic) && isId(topic.id));
  for (const id of twice(known.map(({ topic }) => topic.id))) say("topics.yaml", known.findLast(({ topic }) => topic.id === id).line, `the topic "${id}" is there twice`);
  const words = [];
  const files = from.files();
  for (const id of new Set(known.map(({ topic }) => topic.id))) {
    const line = known.find(({ topic }) => topic.id === id).line;
    if (!files.includes(`${id}.yaml`)) { say("topics.yaml", line, `${id}: the file words/${id}.yaml is missing`); continue; }
    const topic = wordsFrom(from.open(`words/${id}.yaml`), id);
    // An emptied file is an accident far more often than a wish.
    if (!topic.words.length && !topic.problems.length) say(`words/${id}.yaml`, 1, `the file has no words. To drop the topic, delete the file and its line in topics.yaml`);
    words.push(...topic.words);
    problems.push(...topic.problems);
  }
  if (topics.value) for (const file of files) if (!known.some(({ topic }) => file === `${topic.id}.yaml`)) say(`words/${file}`, 1, "add this topic to topics.yaml");
  return { topics: known.map(({ topic }) => topic), sources: isGroup(sources.value) ? sources.value : {}, words, problems, lines: { topics: Object.fromEntries(known.map(({ topic, line }) => [topic.id, line])), sources: sources.names } };
}

/** Every mistake, with its file and line. */
export function check({ topics, sources, words, problems: found = [], lines = {} }) {
  const problems = [...found];
  for (const topic of topics) {
    const say = (text) => problems.push({ file: "topics.yaml", line: lines.topics?.[topic.id] ?? 1, text: `${topic.id}: ${text}` });
    for (const language of LANGUAGES) if (!isText(topic[language])) say(`the name in "${language}" is missing`);
    for (const field of only(topic, ["id", ...LANGUAGES])) say(`unknown field "${field}"`);
    allTextMistakes(topic).forEach(say);
  }
  for (const [id, source] of Object.entries(sources)) {
    const say = (text) => problems.push({ file: "sources.yaml", line: lines.sources?.[id] ?? 1, text: `${id}: ${text}` });
    if (!isId(id)) say(`the id must be in small Latin letters, digits and hyphens, such as "lutsenko-2024"`);
    if (!isGroup(source)) { say(`a source needs "short", "title", "type", "reliable" and "url"`); continue; }
    for (const field of ["title", "short"]) if (!isText(source[field])) say(`"${field}" is missing`);
    if (!SOURCE_TYPES.includes(source.type)) say(`"type" must be one of: ${SOURCE_TYPES.join(", ")}`);
    if (typeof source.reliable !== "boolean") say(`"reliable" must be true or false`);
    if (!isLink(source.url)) say(`"url" must be a link that starts with http`);
    for (const field of only(source, ["short", "title", "type", "reliable", "url"])) say(`unknown field "${field}"`);
    if (isText(source.short) && Object.entries(sources).some(([other, { short } = {}]) => other !== id && short === source.short && Object.keys(sources).indexOf(other) < Object.keys(sources).indexOf(id))) say(`another source is already called "${source.short}"`);
    allTextMistakes(source, { url: 2000, title: 600 }).forEach(say);
  }
  // A broken sources file would make every word look wrong.
  const sourcesKnown = !found.some(({ file }) => file === "sources.yaml");
  const seen = new Map();
  const seenLoosely = new Map();
  const sentences = new Map();
  for (const word of words) {
    const file = `words/${word.topic}.yaml`;
    const say = (text) => problems.push({ file, line: word.line, text: `${isText(word.uk) ? word.uk : "?"}: ${text}` });
    const fields = Object.keys(word).filter((field) => !["topic", "line"].includes(field));
    for (const field of only(word, ["topic", "line", ...FIELDS])) say(`unknown field "${field}"`);
    const ordered = fields.filter((field) => FIELDS.includes(field));
    const early = ordered.find((field, index) => index && FIELDS.indexOf(field) < FIELDS.indexOf(ordered[index - 1]));
    if (early) say(`"${early}" must come before "${ordered[ordered.indexOf(early) - 1]}". The order is: ${FIELDS.join(", ")}`);
    allTextMistakes(Object.fromEntries(fields.map((field) => [field, word[field]])), { ...LIMITS, sources: 400 }).forEach(say);
    if (!isText(word.uk)) say(`"uk" is missing`);
    if (!isText(word.de)) say(`"de" is missing`);
    else germanMistakes(word.de).forEach(say);
    if (word.standard !== undefined && !isText(word.standard)) say(`"standard" must be a word`);
    else if (word.standard !== undefined) [...wrongLetters(word.standard, "standard", "uk"), ...(word.standard.includes("\u0301") ? [`"standard" must be without a stress mark`] : [])].forEach(say);
    meaningMistakes(word).forEach(say);
    if (!["confirmed", "unreliable"].includes(word.status)) say(`"status" must be confirmed or unreliable`);
    if (word.status === "unreliable" && !REASONS.includes(word.reason)) say(`"reason" must be one of: ${REASONS.join(", ")}`);
    if (word.status === "confirmed" && word.reason !== undefined) say(`a confirmed word has no "reason"`);
    routeMistakes(word).forEach(say);
    if (word.note !== undefined && !isText(word.note) && !(isGroup(word.note) && Object.keys(word.note).length && Object.entries(word.note).every(([language, text]) => LANGUAGES.includes(language) && isText(text)))) say(`"note" must be a text, or texts for en, uk and de`);
    exampleMistakes(word).forEach(say);
    for (const text of list(word.examples).flatMap((example) => [example?.uk, example?.de]).filter(isText)) {
      const sentence = text.replaceAll("*", "").toLowerCase();
      if (sentences.has(sentence)) say(`"${text}" is already an example of ${sentences.get(sentence)}`);
      else sentences.set(sentence, word.uk);
    }
    sourceMistakes(word, sources, sourcesKnown).forEach(say);
    if (isText(word.uk)) {
      ukrainianMistakes(word.uk).forEach(say);
      const wordForms = formsOf(word.uk);
      if (!wordForms.length) say(`"uk" has no word in it`);
      if (word.uk.split(",").length > new Set(word.uk.split(",").map(sameWord)).size) say(`"uk" has the same form twice`);
      const here = `${file}, line ${word.line}`;
      const known = wordForms.find((form) => seen.has(form));
      const alike = wordForms.find((form) => seenLoosely.has(loosely(form)));
      if (known) say(`"${known}" is already in ${seen.get(known)}`);
      else if (alike) say(`"${alike}" is already in ${seenLoosely.get(loosely(alike)).where}, written "${seenLoosely.get(loosely(alike)).form}"`);
      for (const form of wordForms) {
        if (!seen.has(form)) seen.set(form, here);
        if (!seenLoosely.has(loosely(form))) seenLoosely.set(loosely(form), { where: here, form });
      }
    }
  }
  return problems;
}

/** The mistakes as lines to print. On GitHub, "::error" shows a mistake next to its line. */
export function printed(problems, onGitHub = Boolean(process.env.GITHUB_ACTIONS)) {
  // A line break in a text must not start a new command for GitHub.
  const safe = (text) => String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  return problems.map(({ file, line, text }) => (onGitHub ? `::error file=${safe(file).replace(/[,:]/g, "")},line=${line}::${safe(text)}` : `${file}, line ${line}: ${text.replace(/[\r\n]+/g, " ")}`));
}
