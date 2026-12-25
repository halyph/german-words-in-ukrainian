import assert from "node:assert/strict";
import { test } from "node:test";
import { csv } from "../scripts/csv.mjs";
import { check, load, wordsFrom } from "../scripts/data.mjs";

const topics = [{ id: "home", en: "Home", uk: "Дім", de: "Haus" }];
const sources = {
  esum: { short: "ЕСУМ", title: "Dictionary", type: "dictionary", reliable: true, url: "https://example.org" },
  blog: { short: "Blog", title: "Blog", type: "blog", reliable: false, url: "https://example.org" },
};
const GOOD = `- uk: дах
  de: das Dach
  meaning: {en: roof}
  status: confirmed
  sources: [esum]
`;
const mistakes = (text) => check({ topics, sources, ...wordsFrom(text, "home") }).map(({ line, text }) => `${line} ${text}`);

test("the words on the site have no mistakes", () => assert.deepEqual(check(load()), []));
test("a correct word passes, and a source can be just its id", () => assert.deepEqual(mistakes(GOOD), []));
test("a mistake names the line of its word", () => {
  assert.deepEqual(mistakes(`${GOOD}\n${GOOD.replace("дах", "плац").replace("confirmed", "sure")}`), [`7 плац: "status" must be confirmed or unreliable`]);
});
test("broken YAML gives a message, not a crash", () => {
  assert.match(mistakes(`${GOOD}- uk: "плац\n  de: der Platz\n`)[0], /not valid YAML/);
  assert.match(mistakes("дах")[0], /must be a list/);
  assert.match(mistakes("- дах")[0], /"uk" is missing/);
  assert.deepEqual(mistakes(""), []);
});
for (const [name, from, to, expected] of [
  ["a confirmed word with only a blog", "[esum]", "[blog]", /reliable/],
  ["an unknown source", "[esum]", "[esum, nobody]", /"nobody" is not in sources.yaml/],
  ["a misspelled field", "status:", "statsu:", /unknown field "statsu"/],
  ["an unreliable word without a reason", "confirmed", "unreliable", /"reason"/],
  ["a different German meaning without translations", "meaning: {en: roof}", "meaning: {en: roof}\n  german_meaning: {en: top}", /"german_meaning" needs "uk"/],
  ["an unknown language in the route", "sources:", "route: {via: [Klingon]}\n  sources:", /Klingon/],
  ["a stress mark", "дах", "да\u0301х", /without a stress mark/],
  ["a number as a word", "дах", "12", /"uk" is missing/],
]) test(`finds ${name}`, () => assert.match(mistakes(GOOD.replace(from, to)).join("\n"), expected));
test("finds a word that is there twice", () => assert.match(mistakes(GOOD + GOOD)[0], /already in words\/home.yaml, line 1/));
for (const [name, twin] of [["with a capital", "Дах"], ["with a stress mark", "да\u0301х"]]) {
  test(`finds a word that is there twice, once ${name}`, () => assert.match(mistakes(GOOD + GOOD.replace("дах", twin)).at(-1), /already in words\/home.yaml, line 1/));
}
test("finds a word that is in two topics", () => {
  const words = ["home", "food"].flatMap((topic) => wordsFrom(GOOD, topic).words);
  const both = [...topics, { id: "food", en: "Food", uk: "Їжа", de: "Essen" }];
  assert.match(check({ topics: both, sources, words, problems: [] })[0].text, /already in words\/home.yaml, line 1/);
});
test("ґрати and грати are two words", () => assert.deepEqual(mistakes(GOOD.replace("дах", "ґрати") + GOOD.replace("дах", "грати")), []));

test("the CSV file has one line per word and keeps commas", () => {
  const { words } = wordsFrom(GOOD.replace("{en: roof}", '{en: "roof, top"}'), "home");
  const lines = csv({ topics, sources, words }).trim().split("\r\n");
  assert.equal(lines.length, 2);
  assert.match(lines[1], /^Home,дах,,"roof, top",/);
});
