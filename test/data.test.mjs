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
for (const [first, twin] of [["м'ята", "м’ята"], ["крейцер, ґрейцар", "ґрейцар"], ["крейцер, ґрейцар", "крейцер"], ["вага", "важити,вага"], ["стосувати(ся)", "стосуватися"], ["стосувати(ся)", "стосувати"], ["на  добраніч", "на добраніч "]]) {
  test(`"${first}" and "${twin}" are the same word`, () => assert.match(mistakes(["плац", first, twin].map((uk) => GOOD.replace("дах", `"${uk}"`)).join(""))[0], /already in words\/home.yaml, line 6/));
}
for (const [name, uk] of [["a Latin letter", "дaх"], ["an invisible sign", "да\u200bх"], ["another stress mark", "да\u0300х"], ["й in two signs", "и\u0306од"]]) {
  test(`finds ${name} in a Ukrainian word`, () => assert.match(mistakes(GOOD.replace("дах", uk))[0], /only have Ukrainian letters/));
}
for (const [name, twin] of [["with a capital", "Дах"], ["with a stress mark", "да\u0301х"]]) {
  test(`finds a word that is there twice, once ${name}`, () => assert.match(mistakes(GOOD + GOOD.replace("дах", twin)).at(-1), /already in words\/home.yaml, line 1/));
}
test("finds a word that is in two topics", () => {
  const words = ["home", "food"].flatMap((topic) => wordsFrom(GOOD, topic).words);
  const both = [...topics, { id: "food", en: "Food", uk: "Їжа", de: "Essen" }];
  assert.match(check({ topics: both, sources, words, problems: [] })[0].text, /already in words\/home.yaml, line 1/);
});
test("ґрати and грати are two words", () => assert.deepEqual(mistakes(GOOD.replace("дах", "ґрати") + GOOD.replace("дах", "грати")), []));

const WITH = (...examples) => GOOD.replace("  status:", `  examples:\n${examples.map(([uk, de]) => `    - uk: "${uk}"\n      de: "${de}"\n`).join("")}  status:`);
const CAT = ["Кіт спить на *даху*.", "Die Katze schläft auf dem *Dach*."];
test("a correct example passes, also without the German word", () => {
  assert.deepEqual(mistakes(WITH(CAT)), []);
  assert.deepEqual(mistakes(WITH(["*Дахи* старі.", "Die *Dächer* sind alt."])), []);
  assert.deepEqual(mistakes(WITH([CAT[0], "Die Katze schläft oben."])), []);
});
for (const [name, text, expected] of [
  ["without German", GOOD.replace("  status:", "  examples:\n    - uk: На *даху*.\n  status:"), /needs both "uk" and "de"/],
  ["that is not in a list", GOOD.replace("  status:", "  examples: На *даху*.\n  status:"), /must be a list/],
  ["without a marked word", WITH(["Кіт спить.", "Die Katze schläft."]), /has no word between stars/],
  ["with one star", WITH(["Кіт на *даху.", CAT[1]]), /between two stars/],
  ["with another word marked", WITH(["*Кіт* на даху.", CAT[1]]), /"Кіт" does not look like a form of "дах"/],
  ["with a stress mark", WITH(["Кіт на *даху\u0301*.", CAT[1]]), /without stress marks/],
  ["that is there twice", WITH(CAT, CAT), /already an example of дах/],
  ["only for one of two meanings", WITH([CAT[0], "Die Katze schläft oben."]).replace("{en: roof}", "{en: roof, de: Haus}\n  german_meaning: {en: top, uk: верх}"), /needs an example of its own/],
  ["with both words marked, although they mean different things", WITH(CAT).replace("{en: roof}", "{en: roof, de: Haus}\n  german_meaning: {en: top, uk: верх}"), /needs an example of its own/],
  ["with only the German word marked, although both mean the same", WITH(CAT, ["Дім без даху.", "Ein Haus ohne *Dach*."]), /needs the Ukrainian word between stars/],
  ["with half a word marked", WITH(["Кіт на *дах*у.", CAT[1]]), /one whole word/],
  ["with several words marked", WITH(["Кіт на *даху спить*.", CAT[1]]), /one whole word/],
  ["that starts with a star, without quotes", GOOD.replace("  status:", "  examples:\n    - uk: *Дахи!*\n      de: Die Dächer!\n  status:"), /^5 put the text that starts with a star in quotes/],
]) test(`finds an example ${name}`, () => assert.match(mistakes(text).join("\n"), expected));

test("a form of the word may change its vowel or add ge-", () => {
  for (const [uk, de, one, other] of [["піст", "das Fasten", "посту", "Fastens"], ["лишати", "lassen", "лишив", "ließ"], ["вербувати", "werben", "вербує", "geworben"], ["важити", "wägen, wiegen", "важить", "wog"]]) {
    const text = WITH([`Слово *${one}*.`, `Wort *${other}*.`]).replace("uk: дах", `uk: ${uk}`).replace("de: das Dach", `de: "${de}"`);
    assert.deepEqual(mistakes(text), []);
  }
});
test("the CSV file shows examples without stars", () => {
  const { words } = wordsFrom(WITH(CAT), "home");
  assert.match(csv({ topics, sources, words }), /,Кіт спить на даху\.,Die Katze schläft auf dem Dach\.\r\n$/);
});
test("the CSV file has one line per word and keeps commas", () => {
  const { words } = wordsFrom(GOOD.replace("{en: roof}", '{en: "roof, top"}'), "home");
  const lines = csv({ topics, sources, words }).trim().split("\r\n");
  assert.equal(lines.length, 2);
  assert.match(lines[1], /^Home,дах,,"roof, top",/);
});
