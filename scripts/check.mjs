// Checks the words without building the site: npm run check
import { appendFileSync } from "node:fs";
import { check, load, printed } from "./data.mjs";

const data = load();
const problems = check(data);
for (const line of printed(problems)) console.error(line);
const result = problems.length ? `${problems.length} to fix` : `${data.words.length} words, ${data.words.filter(({ status }) => status === "confirmed").length} confirmed, no mistakes`;
console.log(result);
// GitHub shows only the first ten mistakes next to their lines. The summary of the run has all of them.
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Check of the words\n\n${result}\n\n${printed(problems, false).map((line) => `- ${line.replace(/([\\`*_<>|[\]])/g, "\\$1")}\n`).join("")}\n`);
process.exit(problems.length ? 1 : 0);
