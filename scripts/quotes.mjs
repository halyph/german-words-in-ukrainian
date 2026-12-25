// Compares the quotes from the dictionary ЕСУМ with its pages: npm run quotes
// The check cannot tell whether a quote is real. This can, but it needs the internet, so it runs by hand.
//   npm run quotes                  every word
//   npm run quotes -- origin/main   only the words added or changed since that version
// The pages are kept in .cache/, so a second run asks only for the new ones.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { changes, version } from "./changes.mjs";
import { DICTIONARY, load } from "./data.mjs";

const CACHE = new URL("../.cache/esum/", import.meta.url);
const PAUSE = 2000; // The dictionary asks for no more than one request in two seconds.
const MISSING = "(no such page)";

/** Only letters and digits count: no tags, stress marks, capitals or punctuation. */
export const bare = (text) => text.normalize("NFD").replace(/\u0301/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", laquo: "«", raquo: "»", ndash: "–", mdash: "—" };
export const pageText = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16))).replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&([a-z]+);/g, (all, name) => ENTITIES[name] ?? all);
/** Does the page say that German had a part in the word? */
export const namesGerman = (text) => /німецьк|(?<!\p{L})(н|нім|нвн|свн|двн|снн|днн|нн|вн|бав|австр)\./u.test(text.toLowerCase());

/** What is wrong with the dictionary source of one word, given the text of its page. */
export function quoteMistakes(word, source, text) {
  if (text === MISSING) return ["the dictionary has no such page"];
  const mistakes = [];
  // A quote may leave words out at ";" or "…", but each part must be on the page, in the same order.
  let from = 0;
  for (const part of (source.says ?? "").split(/;|…|\.\.\./).map(bare).filter(Boolean)) {
    const at = bare(text).indexOf(part, from);
    if (at < 0) { mistakes.push(`the page does not say "${source.says}"`); break; }
    from = at + part.length;
  }
  if (word.status === "confirmed" && !namesGerman(text)) mistakes.push("the page does not name German, yet the word is confirmed");
  return mistakes;
}

async function page(url) {
  const file = new URL(`${encodeURIComponent(decodeURI(url).slice(DICTIONARY.length))}.txt`, CACHE);
  if (existsSync(file)) return { text: readFileSync(file, "utf8"), fresh: false };
  const answer = await fetch(encodeURI(decodeURI(url)), { headers: { "user-agent": "word-list-check" } });
  if (answer.status !== 200 && answer.status !== 404) throw new Error(`${url} answered ${answer.status}`);
  const text = answer.status === 404 ? MISSING : pageText(await answer.text());
  writeFileSync(file, text);
  return { text, fresh: true };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base] = process.argv.slice(2);
  const all = load().words;
  const { added, changed } = base ? changes(load(version(base)).words, all) : { added: all, changed: [] };
  const cited = [...added, ...changed.map(({ word }) => word)].flatMap((word) => (word.sources ?? []).filter(({ id, url }) => id === "esum" && url).map((source) => ({ word, source })));
  mkdirSync(CACHE, { recursive: true });
  let wrong = 0;
  let failed = 0;
  for (const [index, { word, source }] of cited.entries()) {
    try {
      const { text, fresh } = await page(source.url);
      for (const mistake of quoteMistakes(word, source, text)) { wrong += 1; console.log(`words/${word.topic}.yaml, line ${word.line}: ${word.uk}: ${mistake}`); }
      if (fresh) {
        if (process.stderr.isTTY) process.stderr.write(`\r${index + 1} of ${cited.length}`);
        await new Promise((done) => { setTimeout(done, PAUSE); });
      }
    } catch (error) {
      failed += 1;
      console.log(`words/${word.topic}.yaml, line ${word.line}: ${word.uk}: could not be read. ${error.message}`);
    }
  }
  console.log(`\n${cited.length} dictionary pages compared, ${wrong} to look at${failed ? `, ${failed} could not be read` : ""}`);
  process.exit(wrong || failed ? 1 : 0);
}
