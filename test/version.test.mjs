import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { withVersion } from "../scripts/version.mjs";

const site = (file) => withVersion(readFileSync(new URL(`../site/${file}`, import.meta.url), "utf8"), "1");

test("the page and its scripts ask for files of their own version", () => {
  const page = site("index.html");
  for (const file of ["style.css", "app.js", "data.json", "icon.svg"]) assert.ok(page.includes(`"${file}?v=1"`), file);
  const script = site("app.js");
  for (const file of ["./board.js", "./dom.js", "./search.js", "./texts.js", "data.json"]) assert.ok(script.includes(`"${file}?v=1"`), file);
  assert.ok(site("board.js").includes(`"./dom.js?v=1"`));
});
test("the download keeps its plain address", () => assert.ok(site("index.html").includes(`href="german-words-in-ukrainian.csv"`)));
