import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../scripts/data.mjs";
import { plain, score, searchText } from "../site/search.js";

const words = load().words.map((word) => ({ ...word, text: searchText(word) }));
const find = (query) => words.map(({ uk, text }) => ({ uk, points: score(text, plain(query)) })).filter(({ points }) => points).sort((a, b) => b.points - a.points).map(({ uk }) => uk);

for (const [query, first] of [["дах", "дах"], ["Dach", "дах"], ["das Dach", "дах"], ["roof", "дах"], ["ROOF ", "дах"], ["ганок", "ґанок"], ["ґанок", "ґанок"], ["corridor", "ґанок"], ["коридор", "ґанок"], ["костюм", "анцуґ"], ["Kümmel", "кмин"], ["kummel", "кмин"], ["kuemmel", "кмин"], ["поштамт", "поштамт"], ["Postamt", "поштамт"], ["post office", "поштамт"]]) {
  test(`"${query}" finds ${first} first`, () => assert.equal(find(query)[0], first));
}
test("й and и stay different letters", () => assert.notEqual(plain("й"), plain("и")));
test("a word is not found by its example sentence", () => assert.ok(!find("кіт спить").includes("дах")));
test("signs in the search are not a pattern", () => assert.deepEqual(find("(.*"), []));
test("no search shows every word", () => assert.equal(find("").length, words.length));
test("a word with an ending in brackets is found with and without it", () => {
  for (const query of ["стосувати", "стосуватися"]) assert.equal(score(searchText({ uk: "стосувати(ся)", de: "stoßen", meaning: { en: "to concern" } }), plain(query)), 4);
});
