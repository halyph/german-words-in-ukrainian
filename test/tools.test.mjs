import assert from "node:assert/strict";
import { test } from "node:test";
import { changes, lookAlikes, report } from "../scripts/changes.mjs";
import { namesGerman, pageText, quoteMistakes } from "../scripts/quotes.mjs";

const word = (uk, de, more = {}) => ({ uk, de, meaning: { en: "thing" }, status: "confirmed", sources: [{ id: "esum" }], topic: "home", line: 1, ...more });
const sources = { esum: { short: "ЕСУМ", reliable: true } };
const before = [word("дах", "das Dach"), word("плац", "der Platz"), word("цукор", "der Zucker")];
const after = [word("дах", "das Dach", { status: "unreliable", reason: "weak-source", line: 9 }), word("цукор", "der Zucker", { topic: "food" }), word("буда", "die Bude"), word("будка", "die Bude", { standard: "буда" })];

test("a change is told as added, removed and changed words", () => {
  const { added, removed, changed } = changes(before, after);
  assert.deepEqual(added.map(({ uk }) => uk), ["буда", "будка"]);
  assert.deepEqual(removed.map(({ uk }) => uk), ["плац"]);
  assert.deepEqual(changed.map(({ word: { uk }, fields }) => [uk, fields]), [["дах", ["status", "reason"]], ["цукор", ["topic"]]]);
});
test("the same words on other lines are no change", () => {
  assert.deepEqual(changes(before, before.map((one) => ({ ...one, line: one.line + 5 }))), { added: [], removed: [], changed: [] });
});
test("the report counts the words and names each change", () => {
  const { text } = report(before, after, "main", sources);
  assert.match(text, /3 words before, 4 now: 2 added, 1 removed, 2 changed\./);
  assert.match(text, /- \*\*плац\*\* \(der Platz\), was in words\/home.yaml, line 1/);
  assert.match(text, /- \*\*дах\*\* \(das Dach\), words\/home.yaml, line 9: status: confirmed → unreliable; reason: nothing → weak-source/);
  assert.match(text, /- \*\*цукор\*\* .*topic: home → food/);
  assert.match(text, /- 2 confirmed, 0 unreliable\n- 0 with a quote from a source, 2 with a reliable source but no quote, 0 without a reliable source/);
});
test("an added word that resembles another one is pointed out, once", () => {
  const all = [word("дах", "das Dach"), word("шухляда", "die Schublade"), word("шуфляда", "die Schublade", { standard: "шухляда" }), word("дуб", "die Eiche")];
  assert.deepEqual(lookAlikes([all[2]], all).map(({ other, why }) => [other.uk, why]), [["шухляда", ["the same German word", "one letter apart", "one is the standard word of the other"]]]);
  assert.deepEqual(lookAlikes([all[1], all[2]], all).length, 1);
  assert.deepEqual(lookAlikes([all[3]], all), []);
});

const PAGE = pageText(`<html><script>var a = "німецької";</script><h2>ка́хля</h2><div>очевидно, запозичення з польської мови;</div><div>п. kachel походить від <span title="нововерхньонімецька">нвн.</span> Ka&#769;chel &laquo;кахля&raquo;</div></html>`);
const cited = (says) => quoteMistakes(word("кахля", "die Kachel"), { id: "esum", says }, PAGE);
test("a quote is found on the page despite tags, stress marks and left out words", () => {
  assert.deepEqual(cited("очевидно, запозичення з польської мови; походить від нвн. Káchel"), []);
  assert.deepEqual(cited("Запозичення з польської мови … «кахля»"), []);
  assert.deepEqual(cited(undefined), []);
});
test("a quote that is not on the page is found", () => {
  assert.match(cited("запозичення з німецької мови")[0], /the page does not say/);
  assert.match(cited("походить від нвн. Káchel; запозичення з польської мови")[0], /the page does not say/);
});
test("a confirmed word needs a page that names German", () => {
  assert.ok(namesGerman("походить від нвн. Kachel"));
  assert.ok(namesGerman("запозичення з німецької мови"));
  assert.ok(namesGerman("п. obcas походить від н. Absatz"));
  assert.ok(!namesGerman("запозичення з польської мови; п. kachel неясного походження"));
  assert.deepEqual(quoteMistakes(word("кахля", "die Kachel"), { id: "esum" }, "неясне"), ["the page does not name German, yet the word is confirmed"]);
  assert.deepEqual(quoteMistakes(word("кахля", "die Kachel", { status: "unreliable" }), { id: "esum" }, "неясне"), []);
  assert.deepEqual(quoteMistakes(word("кахля", "die Kachel"), { id: "esum" }, "(no such page)"), ["the dictionary has no such page"]);
});
