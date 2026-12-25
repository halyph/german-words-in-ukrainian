// Shows what a change does to the word list: npm run changes
// Compares the files here with another version, main by default: npm run changes -- origin/main
// With --max-removed 20 it fails when more than 20 words are gone.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { FIELDS, load } from "./data.mjs";
import { forms, plain } from "../site/search.js";

const place = (word) => `words/${word.topic}.yaml, line ${word.line}`;
const short = (value) => (typeof value === "string" ? value : JSON.stringify(value) ?? "nothing");
const german = (de) => String(de).split(/, | \+ /).map((part) => plain(part).replace(/^(der|die|das) /, ""));
const ukrainian = (word) => (typeof word.uk === "string" ? forms(word.uk).map((form) => form.toLowerCase()) : []);
/** One letter more, less or different. */
function oneApart(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start += 1;
  const rest = (text, skip) => text.slice(start + skip);
  return rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1);
}

/** The words added, removed and changed between two versions. A word is known by its "uk". */
export function changes(before, after) {
  const old = new Map(before.map((word) => [word.uk, word]));
  const now = new Map(after.map((word) => [word.uk, word]));
  const changed = [];
  for (const word of after) {
    const was = old.get(word.uk);
    if (!was) continue;
    const fields = [...FIELDS, "topic"].filter((field) => JSON.stringify(was[field]) !== JSON.stringify(word[field]));
    if (fields.length) changed.push({ word, was, fields });
  }
  return { added: after.filter((word) => !old.has(word.uk)), removed: before.filter((word) => !now.has(word.uk)), changed };
}

/** Added words that resemble another word. Most are fine, such as two words from one German word, but a second entry for one word hides here. */
export function lookAlikes(added, all) {
  const found = [];
  for (const word of added) {
    for (const other of all) {
      if (other === word || (added.includes(other) && all.indexOf(other) > all.indexOf(word))) continue;
      const why = [];
      if (typeof word.de === "string" && typeof other.de === "string" && german(word.de).some((one) => german(other.de).includes(one))) why.push("the same German word");
      if (ukrainian(word).some((one) => one.length > 3 && ukrainian(other).some((two) => oneApart(one, two)))) why.push("one letter apart");
      if (ukrainian(word).includes(other.standard) || ukrainian(other).includes(word.standard)) why.push(`one is the standard word of the other`);
      if (why.length) found.push({ word, other, why });
    }
  }
  return found;
}

/** The report, as Markdown. */
export function report(before, after, base, sources = {}) {
  const { added, removed, changed } = changes(before, after);
  const name = (word) => `**${short(word.uk)}** (${short(word.de)})`;
  const lines = [`## Changes to the word list, compared with ${base}`, "", `${before.length} words before, ${after.length} now: ${added.length} added, ${removed.length} removed, ${changed.length} changed.`, ""];
  if (removed.length) lines.push(`### Removed: ${removed.length}`, "", ...removed.map((word) => `- ${name(word)}, was in ${place(word)}`), "");
  if (changed.length) {
    lines.push(`### Changed: ${changed.length}`, "");
    for (const { word, was, fields } of changed) {
      const told = fields.map((field) => (["de", "status", "reason", "standard", "topic"].includes(field) ? `${field}: ${short(was[field])} → ${short(word[field])}` : field));
      lines.push(`- ${name(word)}, ${place(word)}: ${told.join("; ")}`);
    }
    lines.push("");
  }
  if (added.length) {
    const count = (test) => added.filter(test).length;
    const reliable = (word) => (word.sources ?? []).some(({ id }) => sources[id]?.reliable);
    const quoted = (word) => (word.sources ?? []).some(({ says }) => says);
    lines.push(`### Added: ${added.length}`, "",
      `- ${count(({ status }) => status === "confirmed")} confirmed, ${count(({ status }) => status === "unreliable")} unreliable`,
      `- ${count(quoted)} with a quote from a source, ${count((word) => !quoted(word) && reliable(word))} with a reliable source but no quote, ${count((word) => !reliable(word))} without a reliable source`,
      `- ${count(({ german_meaning }) => german_meaning)} whose German word means something else, ${count(({ examples }) => examples)} with example sentences`, "",
      "| Topic | Added |", "|---|---|", ...[...new Set(added.map(({ topic }) => topic))].map((topic) => `| ${topic} | ${count((word) => word.topic === topic)} |`), "",
      "<details><summary>All added words</summary>", "",
      ...added.map((word) => `- ${name(word)}: ${short(word.meaning?.en)}; ${short(word.status)}${word.reason ? `, ${word.reason}` : ""}; ${(word.sources ?? []).map(({ id }) => id).join(", ")}; ${place(word)}`), "", "</details>", "");
    const alike = lookAlikes(added, after);
    if (alike.length) lines.push(`### Added words that resemble another word: ${alike.length}`, "", "Most are fine, such as two words that come from one German word. A second entry for the same word would show up here.", "", ...alike.map(({ word, other, why }) => `- ${name(word)}, ${place(word)}, and ${name(other)}, ${place(other)}: ${why.join(", ")}`), "");
  }
  return { text: lines.join("\n"), added, removed, changed };
}

/** Reads the files of another version from git. */
export const version = (base) => {
  const git = (...parts) => execFileSync("git", parts, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 28 });
  return { open: (file) => git("show", `${base}:${file}`), files: () => git("ls-tree", "--name-only", `${base}:words`).split("\n").filter(Boolean) };
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = process.argv.slice(2);
  const limitAt = options.indexOf("--max-removed");
  const limit = limitAt < 0 ? Infinity : Number(options.splice(limitAt, 2)[1]);
  const base = options[0] || "origin/main";
  let before;
  try {
    before = load(version(base));
  } catch {
    // The first push of a branch, for example, has nothing to compare with.
    console.log(`Cannot read the version "${base}", so there is nothing to compare.`);
    process.exit(0);
  }
  const after = load();
  const { text, removed } = report(before.words, after.words, base, after.sources);
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  if (removed.length > limit) {
    console.error(`${removed.length} words are gone, and at most ${limit} may go in one change. If they should go, raise --max-removed in .github/workflows/site.yml in the same change.`);
    process.exit(1);
  }
}
