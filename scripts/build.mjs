// Checks the words and writes the site to dist/.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { csv } from "./csv.mjs";
import { check, load } from "./data.mjs";
import { withVersion } from "./version.mjs";

const data = load();
const problems = check(data);
if (problems.length) {
  // On GitHub, "::error" shows the mistake next to its line.
  for (const { file, line, text } of problems) console.error(process.env.GITHUB_ACTIONS ? `::error file=${file},line=${line}::${text}` : `${file}, line ${line}: ${text}`);
  console.error(`${problems.length} to fix`);
  process.exit(1);
}

const FONTS = { "fira-sans-condensed": [400, 600, 700], "roboto-condensed": [400, 700] };
const { topics, sources, words } = data;
const repository = process.env.GITHUB_REPOSITORY ?? "halyph/german-words-in-ukrainian";

rmSync("dist", { recursive: true, force: true });
cpSync("site", "dist", { recursive: true });
mkdirSync("dist/fonts");
for (const [font, weights] of Object.entries(FONTS)) {
  const from = `node_modules/@fontsource/${font}`;
  cpSync(`${from}/LICENSE`, `dist/fonts/${font}-license.txt`);
  for (const weight of weights) for (const script of ["latin", "cyrillic"]) cpSync(`${from}/files/${font}-${script}-${weight}-normal.woff2`, `dist/fonts/${font}-${script}-${weight}.woff2`);
}
writeFileSync("dist/data.json", JSON.stringify({ repository, topics, sources, words }));
writeFileSync("dist/german-words-in-ukrainian.csv", csv(data));

// Only the published site counts visitors. "spa: false" counts a visit once, not every opened word.
const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
const counter = token ? `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token, spa: false })}'></script>` : "";
writeFileSync("dist/index.html", readFileSync("dist/index.html", "utf8").replace("<!-- visitor counter -->\n", counter && `${counter}\n`));

const files = readdirSync("dist").filter((file) => /\.(html|js|css|json|svg)$/.test(file)).sort();
const version = files.reduce((hash, file) => hash.update(readFileSync(`dist/${file}`)), createHash("sha256")).digest("hex").slice(0, 10);
for (const file of files.filter((name) => /\.(html|js)$/.test(name))) writeFileSync(`dist/${file}`, withVersion(readFileSync(`dist/${file}`, "utf8"), version));
console.log(`${words.length} words, ${words.filter(({ status }) => status === "confirmed").length} confirmed`);
