import assert from "node:assert/strict";
import { test } from "node:test";
import { ORIGINS, REASONS, SOURCE_TYPES } from "../scripts/data.mjs";
import { routeText, texts } from "../site/texts.js";

for (const language of ["uk", "de"]) {
  test(`${language} has the same texts as English`, () => assert.deepEqual(Object.keys(texts[language]).sort(), Object.keys(texts.en).sort()));
  test(`${language} names every origin`, () => assert.deepEqual(Object.keys(texts[language].origins).sort(), [...ORIGINS].sort()));
}
test("every reason and source type has a text", () => {
  for (const { reasons, types } of Object.values(texts)) {
    assert.deepEqual(Object.keys(reasons).sort(), [...REASONS].sort());
    assert.deepEqual(Object.keys(types).sort(), [...SOURCE_TYPES].sort());
  }
});
test("the way of a word reads as a sentence", () => {
  const route = { via: ["Polish", "Russian"], root: "Italian" };
  assert.equal(routeText("en", route), "through Polish and Russian, originally Italian");
  assert.equal(routeText("uk", route), "через польську і російську, первісно італійське");
  assert.equal(routeText("de", route), "über das Polnische und Russische, ursprünglich italienisch");
  assert.equal(routeText("en"), "");
});
test("Ukrainian counts words correctly", () => assert.deepEqual([1, 2, 5, 11, 21, 112].map(texts.uk.count), ["1 слово", "2 слова", "5 слів", "11 слів", "21 слово", "112 слів"]));
