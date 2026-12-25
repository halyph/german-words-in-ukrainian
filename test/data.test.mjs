import assert from "node:assert/strict";
import { test } from "node:test";
import { csv } from "../scripts/csv.mjs";
import { check, load, printed, wordsFrom } from "../scripts/data.mjs";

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
const twins = (first, twin) => mistakes(["плац", first, twin].map((uk) => GOOD.replace("дах", `"${uk}"`)).join(""));
for (const [first, twin] of [["крейцер, ґрейцар", "ґрейцар"], ["крейцер, ґрейцар", "крейцер"], ["вага", "важити, вага"], ["стосувати(ся)", "стосуватися"], ["стосувати(ся)", "стосувати"]]) {
  test(`"${first}" and "${twin}" are the same word`, () => assert.deepEqual(twins(first, twin), [`11 ${twin}: "${twin.split(", ").at(-1)}" is already in words/home.yaml, line 6`]));
}
for (const [first, twin] of [["м'ята", "мята"], ["штрейкбрехер", "штрейк-брехер"], ["на-гора", "на гора"], ["стосуватися", "стосувати-ся"]]) {
  test(`"${first}" and "${twin}" are the same word, written differently`, () => assert.deepEqual(twins(first, twin), [`11 ${twin}: "${twin}" is already in words/home.yaml, line 6, written "${first}"`]));
}
test("a word may have an apostrophe, a hyphen, several words and an ending in brackets", () => {
  assert.deepEqual(mistakes(["м'ята", "на-гора", "на добраніч", "стосувати(ся)", "крейцер, ґрейцар", "їжак"].map((uk) => GOOD.replace("дах", `"${uk}"`)).join("")), []);
});
for (const [name, uk, expected] of [
  ["a Latin letter", "дaх", /only have Ukrainian letters, but has "a" \(U\+0061\)/],
  ["an invisible sign", "да\u200bх", /invisible sign, U\+200B/],
  ["a space that is not a space", "на\u00a0добраніч", /U\+00A0/],
  ["another stress mark", "да\u0300х", /only have Ukrainian letters/],
  ["й in two signs", "и\u0306од", /a letter made of two signs/],
  ["a letter of old Cyrillic that looks like в", "да\u1c80", /only have Ukrainian letters, but has "\u1c80" \(U\+1C80\)/],
  ["a Russian letter", "дых", /"ы" \(U\+044B\)/],
  ["a curly apostrophe", "м’ята", /"’" \(U\+2019\)/],
  ["a slash", "крейцер/ґрейцар", /"\/" \(U\+002F\)/],
  ["a digit", "дах2", /"2"/],
  ["a capital", "Дах", /small letters/],
  ["only brackets", "()", /must look like/],
  ["a comma at the end", "дах,", /must look like/],
  ["a missing space after the comma", "крейцер,ґрейцар", /must look like/],
  ["a space before the brackets", "стосувати (ся)", /must look like/],
  ["a space in front", " дах", /starts or ends with a space/],
  ["two spaces", "на  добраніч", /two spaces in a row/],
  ["the same form twice", "дах, дах", /the same form twice/],
  ["a word glued to the next", `д${"ах".repeat(25)}`, /longer than 40 signs/],
]) test(`finds ${name} in a Ukrainian word`, () => assert.match(mistakes(GOOD.replace("дах", `"${uk}"`)).join("\n"), expected));

const change = (from, to) => mistakes(GOOD.replace(from, to)).join("\n");
for (const de of ["das Dach", "reiben", "sich bewerben", "wägen, wiegen", "die Bank + das Bett", "der große Bär", "die Hals-Nasen", "Gummi-", "die Straße"]) {
  test(`"${de}" is a German word`, () => assert.equal(change("das Dach", `"${de}"`), ""));
}
for (const de of ["Dach", "das dach", "dass Dach", "Dach, das", "the roof", "das Dach?", "das *Dach*", "das  Dach", "das Dach,reiben"]) {
  test(`"${de}" is not a German word`, () => assert.match(change("das Dach", `"${de}"`), /"de" must be a noun with its article/));
}
for (const [name, from, to, expected] of [
  ["a Ukrainian letter in the German word", "das Dach", "das Dаch", /"de" has the Ukrainian letter "а" \(U\+0430\), but it is German/],
  ["a missing German word", "  de: das Dach\n", "", /"de" is missing/],
  ["a missing meaning", "{en: roof}", "{de: Dach}", /"meaning" needs "en"/],
  ["a meaning that is not a group", "{en: roof}", "roof", /"meaning" must look like/],
  ["a Ukrainian meaning", "{en: roof}", "{en: roof, uk: дах}", /"meaning" has "en" and "de", not "uk"/],
  ["a meaning in the wrong alphabet", "{en: roof}", "{en: дах}", /"meaning.en" has the Ukrainian letter "д"/],
  ["a look-alike letter in a meaning", "{en: roof}", "{en: rоof}", /"rоof" mixes Latin and Ukrainian letters, see "о" \(U\+043E\)/],
  ["a German meaning that says the same", "{en: roof}", "{en: roof, de: Dach}\n  german_meaning: {en: Roof, uk: дах}", /says the same as "meaning"/],
  ["a German meaning without the meaning in German", "{en: roof}", "{en: roof}\n  german_meaning: {en: top, uk: верх}", /"meaning" needs "de"/],
  ["a standard word that is no text", "  status:", "  standard: 5\n  status:", /"standard" must be a word/],
  ["a standard word in Latin letters", "  status:", "  standard: roof\n  status:", /"standard" has the Latin letter "r"/],
  ["a standard word with a stress mark", "  status:", "  standard: да\u0301х\n  status:", /"standard" must be without a stress mark/],
  ["a reason on a confirmed word", "confirmed", "confirmed\n  reason: weak-source", /a confirmed word has no "reason"/],
  ["an empty reason on a confirmed word", "confirmed", "confirmed\n  reason: ''", /a confirmed word has no "reason"/],
  ["an empty route", "sources:", "route: {}\n  sources:", /"route" must look like/],
  ["a route without languages", "sources:", "route: {via: []}\n  sources:", /"route" must look like/],
  ["a misspelled field in the route", "sources:", "route: {through: [Polish]}\n  sources:", /"route" must look like/],
  ["two oldest origins", "sources:", "route: {root: [Latin, Greek]}\n  sources:", /"route" must look like/],
  ["a language twice in the route", "sources:", "route: {via: [Polish], root: Polish}\n  sources:", /"Polish" is twice in "route"/],
  ["a note that is a number", "sources: [esum]", "sources: [esum]\n  note: 5", /"note" must be a text/],
  ["a note in an unknown language", "sources: [esum]", "sources: [esum]\n  note: {fr: bonjour}", /"note" must be a text/],
  ["a text that # cuts short", "sources: [esum]", "sources: [esum]\n  note: see issue #5", /the text after "#" would be lost/],
  ["fields in another order", "  status: confirmed\n  sources: [esum]", "  sources: [esum]\n  status: confirmed", /"status" must come before "sources"/],
  ["a field that the site sets itself", "sources:", "line: 5\n  sources:", /unknown field "line"/],
  ["a line break in a text", "{en: roof}", '{en: "roof\\ntop"}', /"meaning.en" has a line break/],
  ["a very long meaning", "{en: roof}", `{en: ${"roof ".repeat(20)}}`, /"meaning.en" is longer than 80 signs/],
  ["missing sources", "  sources: [esum]\n", "", /"sources" is missing/],
  ["empty sources", "[esum]", "[]", /"sources" is missing/],
  ["a source twice", "[esum]", "[esum, esum]", /source "esum" is there twice/],
  ["a source without an id", "[esum]", "[{url: https://goroh.pp.ua/Етимологія/дах}]", /a source must be an id/],
  ["a source with a list as its id", "[esum]", "[{id: [esum]}]", /a source must be an id/],
  ["a misspelled field in a source", "[esum]", "[{id: esum, link: x}]", /unknown field "link" in the source esum/],
  ["a link that is no link", "[esum]", '[{id: esum, url: "https://)"}]', /the "url" of esum must be a link/],
  ["a link to another site than the source", "[esum]", "[{id: blog, url: https://example.com/дах}, esum]", /the "url" of blog must be a page of example.org/],
  ["a quote that says nothing", "[esum]", "[esum, {id: blog, url: https://example.org/дах, says: '?'}]", /"says" of blog must be a text/],
  ["a quote without its page", "[esum]", "[{id: esum, says: запозичення з німецької мови}]", /"says" of esum needs the "url"/],
]) test(`finds ${name}`, () => assert.match(change(from, to), expected));

const dictionary = { ...sources, esum: { ...sources.esum, url: "https://goroh.pp.ua/Етимологія" } };
const linked = (uk, url) => check({ topics, sources: dictionary, ...wordsFrom(GOOD.replace("дах", `"${uk}"`).replace("[esum]", `[{id: esum, url: "${url}"}]`), "home") }).map(({ text }) => text).join("\n");
test("a dictionary link may name any form of the word, or be written with percent signs", () => {
  for (const [uk, page] of [["крейцер, ґрейцар", "ґрейцар"], ["стосувати(ся)", "стосуватися"], ["дах", encodeURI("дах")], ["лицар", "рицар"]]) assert.equal(linked(uk, `https://goroh.pp.ua/Етимологія/${page}`), "");
});
for (const [name, url] of [["the page of another word", "https://goroh.pp.ua/Етимологія/плац"], ["another part of the dictionary", "https://goroh.pp.ua/Тлумачення/дах"]]) {
  test(`finds a dictionary link to ${name}`, () => assert.match(linked("дах", url), /the "url" of esum must be https:\/\/goroh.pp.ua\/Етимологія\/дах/));
}
test("a quote from a dictionary keeps its own mix of letters", () => {
  assert.equal(change("[esum]", '[esum, {id: blog, url: https://example.org/дах, says: "псл. kotьlъ, запозичене з готської мови"}]'), "");
});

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

// The files as a whole.
const FILES = {
  "topics.yaml": "- {id: home, en: Home, uk: Дім, de: Haus}\n",
  "sources.yaml": "esum:\n  short: ЕСУМ\n  title: Dictionary\n  type: dictionary\n  reliable: true\n  url: https://example.org\n",
  "words/home.yaml": GOOD,
};
const whole = (changed) => {
  const files = { ...FILES, ...changed };
  const names = () => Object.keys(files).filter((file) => file.startsWith("words/")).map((file) => file.slice(6));
  return printed(check(load({ open: (file) => files[file], files: names })), false).join("\n");
};
test("correct files pass", () => assert.equal(whole({}), ""));
for (const [name, changed, expected] of [
  ["an emptied file of words", { "words/home.yaml": "" }, /^words\/home.yaml, line 1: the file has no words/],
  ["a file of words with only a remark", { "words/home.yaml": "# later\n" }, /the file has no words/],
  ["emptied topics", { "topics.yaml": "" }, /topics.yaml, line 1: the file must be a list of topics/],
  ["topics that are not a list", { "topics.yaml": "home: Home\n" }, /must be a list of topics/],
  ["an empty topic", { "topics.yaml": `${FILES["topics.yaml"]}-\n` }, /topics.yaml, line 2: a topic needs an "id"/],
  ["a topic id with capitals and spaces", { "topics.yaml": '- {id: "Home Stuff!", en: Home, uk: Дім, de: Haus}\n' }, /a topic needs an "id" in small Latin letters/],
  ["a topic that is there twice", { "topics.yaml": FILES["topics.yaml"].repeat(2) }, /^topics.yaml, line 2: the topic "home" is there twice$/],
  ["a topic without its file", { "topics.yaml": `${FILES["topics.yaml"]}- {id: food, en: Food, uk: Їжа, de: Essen}\n` }, /topics.yaml, line 2: food: the file words\/food.yaml is missing/],
  ["a file without its topic", { "words/food.yaml": GOOD.replace("дах", "плац") }, /words\/food.yaml, line 1: add this topic to topics.yaml/],
  ["a topic without a name", { "topics.yaml": "- {id: home, en: Home, uk: Дім}\n" }, /home: the name in "de" is missing/],
  ["a misspelled field in a topic", { "topics.yaml": "- {id: home, en: Home, uk: Дім, de: Haus, fr: Maison}\n" }, /home: unknown field "fr"/],
  ["emptied sources", { "sources.yaml": "" }, /sources.yaml, line 1: the file must hold the sources/],
  ["sources that are a list", { "sources.yaml": "- esum\n" }, /the file must hold the sources/],
  ["a source that is only a text", { "sources.yaml": `${FILES["sources.yaml"]}blog: Blog\n` }, /sources.yaml, line 7: blog: a source needs/],
  ["a source without a title", { "sources.yaml": FILES["sources.yaml"].replace("  title: Dictionary\n", "") }, /esum: "title" is missing/],
  ["a source of an unknown type", { "sources.yaml": FILES["sources.yaml"].replace("type: dictionary", "type: book") }, /esum: "type" must be one of/],
  ["a source that is neither reliable nor not", { "sources.yaml": FILES["sources.yaml"].replace("reliable: true", "reliable: maybe") }, /esum: "reliable" must be true or false/],
  ["a misspelled field in a source", { "sources.yaml": FILES["sources.yaml"].replace("reliable: true", "reliable: true\n  relaible: false") }, /esum: unknown field "relaible"/],
  ["a source without a link", { "sources.yaml": FILES["sources.yaml"].replace("https://example.org", "example") }, /esum: "url" must be a link/],
  ["a source id with capitals", { "sources.yaml": FILES["sources.yaml"].replace("esum:", "ESUM:"), "words/home.yaml": GOOD.replace("esum", "ESUM") }, /ESUM: the id must be in small Latin letters/],
  ["two sources with one name", { "sources.yaml": FILES["sources.yaml"] + FILES["sources.yaml"].replace("esum:", "other:") }, /sources.yaml, line 7: other: another source is already called "ЕСУМ"/],
  ["a source that is there twice", { "sources.yaml": FILES["sources.yaml"].repeat(2) }, /not valid YAML/],
  ["a field that is there twice", { "words/home.yaml": GOOD.replace("  status:", "  de: der Platz\n  status:") }, /not valid YAML/],
  ["a byte-order mark", { "words/home.yaml": `\ufeff${GOOD}` }, /^words\/home.yaml, line 1: the file starts with an invisible sign \(a byte-order mark\)[^\n]*$/],
]) test(`finds ${name}`, () => assert.match(whole(changed), expected));
test("a mistake is printed for GitHub without starting a command of its own", () => {
  assert.deepEqual(printed([{ file: "words/home.yaml", line: 3, text: "дах\n::warning::100%" }], true), ["::error file=words/home.yaml,line=3::дах%0A::warning::100%25"]);
  assert.deepEqual(printed([{ file: "words/home.yaml", line: 3, text: "дах: wrong" }], false), ["words/home.yaml, line 3: дах: wrong"]);
});
test("the CSV file does not let a text become a formula", () => {
  const { words } = wordsFrom(GOOD.replace("{en: roof}", `{en: '=HYPERLINK("http://x","y")'}`), "home");
  assert.match(csv({ topics, sources, words }), /,"'=HYPERLINK\(""http:\/\/x"",""y""\)",/);
});
