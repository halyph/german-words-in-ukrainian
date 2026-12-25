// Reads the YAML files and checks them. Used by the build and by the tests.
import { readFileSync, readdirSync } from "node:fs";
import { LineCounter, parseDocument, visit } from "yaml";
import { plain } from "../site/search.js";

export const LANGUAGES = ["en", "uk", "de"];
export const REASONS = ["other-origin", "related-word", "older-loan", "sources-disagree", "weak-source"];
export const ORIGINS = ["Polish", "Russian", "Czech", "Slovak", "Hungarian", "French", "Italian", "Latin", "Greek", "Arabic", "English", "Dutch", "Spanish", "Turkic", "Gothic", "Persian", "Slavic"];
export const SOURCE_TYPES = ["dictionary", "study", "article", "blog"];
const FIELDS = ["uk", "de", "meaning", "standard", "german_meaning", "status", "reason", "route", "sources", "note", "examples"];

const root = new URL("..", import.meta.url);
const isText = (value) => typeof value === "string" && value.trim() !== "";
/** Capitals, stress marks, spaces and the kind of apostrophe do not make a new word. ґ and г do: ґрати, грати. */
const sameWord = (text) => text.trim().replace(/\s+/g, " ").toLowerCase().replace(/\u0301/g, "").replace(/[’ʼ`]/g, "'");
/** "крейцер, ґрейцар" is two forms of one word, and so is "стосувати(ся)". */
const formsOf = (text) => [...new Set(text.split(",").flatMap((form) => [form.replace(/\(.*?\)/g, ""), form.replace(/[()]/g, "")]).map(sameWord).filter(Boolean))];
/** A Latin letter that looks Ukrainian, or a sign nobody sees, would hide the word from the search and from the check for duplicates. */
const UKRAINIAN = /^[а-щьюяґєії'’ʼ ,()\u0301-]+$/i;
const isLink = (value) => isText(value) && /^https?:\/\/\S+$/.test(value);
const isGroup = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const list = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);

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
    for (const field of Object.keys(example)) if (!["uk", "de", "source"].includes(field)) mistakes.push(`unknown field "${field}" in an example`);
    if (example.source !== undefined && !isText(example.source)) mistakes.push(`"source" of an example must be a text`);
    for (const language of ["uk", "de"]) {
      const text = example[language];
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

/** Reads one YAML text. Lines are the line numbers of the items when the text is a list. */
export function read(text, file) {
  const lineCounter = new LineCounter();
  const document = parseDocument(text, { lineCounter });
  const problems = document.errors.map((error) => ({
    file,
    line: error.linePos?.[0].line ?? 1,
    text: `this is not valid YAML. ${error.message.split("\n")[0]}`,
  }));
  // YAML gives a star at the start of a text its own meaning.
  visit(document, { Alias: (_, { source, range }) => { problems.push({ file, line: lineCounter.linePos(range[0]).line, text: `put the text that starts with a star in quotes: "*${source}"` }); } });
  const lines = (document.contents?.items ?? []).map((item) => (item?.range ? lineCounter.linePos(item.range[0]).line : 1));
  return { value: problems.length ? null : document.toJS(), lines, problems };
}

/** Turns the texts of one topic file into words. A source may be written as just its id. */
export function wordsFrom(text, topic) {
  const file = `words/${topic}.yaml`;
  const { value, lines, problems } = read(text, file);
  if (value != null && !Array.isArray(value)) problems.push({ file, line: 1, text: `the file must be a list, each word starts with "- uk:"` });
  const words = (Array.isArray(value) ? value : []).map((word, index) => ({
    ...(isGroup(word) ? word : {}),
    ...(isGroup(word) && word.sources !== undefined && { sources: list(word.sources).map((source) => (isText(source) ? { id: source } : source)) }),
    topic,
    line: lines[index],
  }));
  return { words, problems };
}

export function load() {
  const open = (file) => readFileSync(new URL(file, root), "utf8");
  const topics = read(open("topics.yaml"), "topics.yaml");
  const sources = read(open("sources.yaml"), "sources.yaml");
  const problems = [...topics.problems, ...sources.problems];
  const words = [];
  const files = readdirSync(new URL("words/", root)).filter((file) => !file.startsWith("."));
  for (const { id } of topics.value ?? []) {
    if (!files.includes(`${id}.yaml`)) {
      problems.push({ file: "topics.yaml", line: 1, text: `${id}: the file words/${id}.yaml is missing` });
      continue;
    }
    const topic = wordsFrom(open(`words/${id}.yaml`), id);
    words.push(...topic.words);
    problems.push(...topic.problems);
  }
  if (topics.value) {
    for (const file of files) {
      if (!topics.value.some(({ id }) => file === `${id}.yaml`)) problems.push({ file: `words/${file}`, line: 1, text: "add this topic to topics.yaml" });
    }
  }
  return { topics: topics.value ?? [], sources: sources.value ?? {}, words, problems };
}

/** Every mistake, with its file and line. */
export function check({ topics, sources, words, problems: found = [] }) {
  const problems = [...found];
  for (const topic of topics) {
    for (const language of LANGUAGES) {
      if (!isText(topic[language])) problems.push({ file: "topics.yaml", line: 1, text: `${topic.id}: the name in "${language}" is missing` });
    }
  }
  for (const [id, source] of Object.entries(sources)) {
    const say = (text) => problems.push({ file: "sources.yaml", line: 1, text: `${id}: ${text}` });
    for (const field of ["title", "short"]) if (!isText(source?.[field])) say(`"${field}" is missing`);
    if (!SOURCE_TYPES.includes(source?.type)) say(`"type" must be one of: ${SOURCE_TYPES.join(", ")}`);
    if (typeof source?.reliable !== "boolean") say(`"reliable" must be true or false`);
    if (!isLink(source?.url)) say(`"url" must be a link that starts with http`);
  }
  // A broken sources file would make every word look wrong.
  const sourcesKnown = !found.some(({ file }) => file === "sources.yaml");
  const seen = new Map();
  const sentences = new Map();
  for (const word of words) {
    const file = `words/${word.topic}.yaml`;
    const say = (text) => problems.push({ file, line: word.line, text: `${isText(word.uk) ? word.uk : "?"}: ${text}` });
    for (const field of Object.keys(word)) if (!["topic", "line", ...FIELDS].includes(field)) say(`unknown field "${field}"`);
    if (!isText(word.uk)) say(`"uk" is missing`);
    if (!isText(word.de)) say(`"de" is missing`);
    if (word.standard !== undefined && !isText(word.standard)) say(`"standard" must be a word`);
    if (!isText(word.meaning?.en)) say(`"meaning" needs "en"`);
    for (const field of ["meaning", "german_meaning"]) {
      if (word[field] === undefined) continue;
      if (!isGroup(word[field])) { say(`"${field}" must look like {en: roof}`); continue; }
      for (const [language, text] of Object.entries(word[field])) if (!LANGUAGES.includes(language) || !isText(text)) say(`"${field}" has a mistake at "${language}"`);
    }
    if (word.german_meaning) {
      if (!isText(word.meaning?.de)) say(`"meaning" needs "de", because the German word means something else`);
      for (const language of ["en", "uk"]) if (!isText(word.german_meaning[language])) say(`"german_meaning" needs "${language}"`);
    }
    if (!["confirmed", "unreliable"].includes(word.status)) say(`"status" must be confirmed or unreliable`);
    if (word.status === "unreliable" && !REASONS.includes(word.reason)) say(`"reason" must be one of: ${REASONS.join(", ")}`);
    if (word.status === "confirmed" && word.reason) say(`a confirmed word has no "reason"`);
    if (word.route !== undefined && !(isGroup(word.route) && (word.route.via === undefined || Array.isArray(word.route.via)))) say(`"route" must look like {via: [Polish], root: Latin}`);
    else for (const language of [...(word.route?.via ?? []), ...list(word.route?.root)]) if (!ORIGINS.includes(language)) say(`unknown language "${language}" in "route"`);
    if (word.note !== undefined && !isText(word.note) && !(isGroup(word.note) && Object.keys(word.note).length && Object.entries(word.note).every(([language, text]) => LANGUAGES.includes(language) && isText(text)))) say(`"note" must be a text, or texts for en, uk and de`);
    exampleMistakes(word).forEach(say);
    for (const text of list(word.examples).flatMap((example) => [example?.uk, example?.de]).filter(isText)) {
      const sentence = text.replaceAll("*", "").toLowerCase();
      if (sentences.has(sentence)) say(`"${text}" is already an example of ${sentences.get(sentence)}`);
      else sentences.set(sentence, word.uk);
    }
    const cited = word.sources ?? [];
    if (!cited.length) say(`"sources" is missing`);
    for (const source of cited) {
      if (sourcesKnown && !Object.hasOwn(sources, source?.id)) say(`source "${source?.id}" is not in sources.yaml`);
      if (source?.url !== undefined && !isLink(source.url)) say(`the "url" of ${source.id} must be a link that starts with http`);
      if (source?.says !== undefined && !isText(source.says)) say(`"says" of ${source.id} must be a text`);
    }
    if (sourcesKnown && word.status === "confirmed" && !cited.some((source) => sources[source?.id]?.reliable)) say("a confirmed word needs a source marked reliable");
    if (isText(word.uk)) {
      if (word.uk.includes("\u0301")) say(`"uk" must be without a stress mark`);
      else if (!UKRAINIAN.test(word.uk)) say(`"uk" may only have Ukrainian letters, and one here is Latin or an invisible sign`);
      const forms = formsOf(word.uk);
      const known = forms.find((form) => seen.has(form));
      if (known) say(`is already in ${seen.get(known)}`);
      for (const form of forms) if (!seen.has(form)) seen.set(form, `${file}, line ${word.line}`);
    }
  }
  return problems;
}
