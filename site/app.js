import { boardWords, showOnBoard } from "./board.js";
import { h } from "./dom.js";
import { plain, score, searchText } from "./search.js";
import { routeText, texts } from "./texts.js";

const PAGE = 60;
const LANGUAGES = ["en", "uk", "de"];
const LOOKS = { sign: "#0057b7", board: "#ffd60a" }; // with the colour of the browser bar
const SHOW = ["all", "confirmed", "unreliable", "differs"];
const $ = (id) => document.getElementById(id);

const parameters = new URLSearchParams(location.search);
const oneOf = (value, allowed) => (allowed.includes(value) ? value : undefined);
// A private window may refuse to store anything.
const saved = (name) => { try { return localStorage.getItem(name); } catch { return null; } };
const save = (name, value) => { try { localStorage.setItem(name, value); } catch { /* not remembered */ } };
let language = oneOf(parameters.get("lang"), LANGUAGES) ?? oneOf(saved("language"), LANGUAGES) ?? navigator.languages?.map((tag) => tag.slice(0, 2)).find((tag) => LANGUAGES.includes(tag)) ?? "en";
let look = oneOf(saved("look"), Object.keys(LOOKS)) ?? "sign";
let query = parameters.get("q") ?? "";
let topic = parameters.get("topic") ?? "";
let show = oneOf(parameters.get("show"), SHOW) ?? "confirmed";
let limit = PAGE;
let data;
let boardWord;
let openedHere = false;

const t = () => texts[language];
const article = (de) => /^(der|die|das) /.exec(de)?.[1] ?? "none";
const german = (de, tag = "span") => h(tag, { lang: "de", class: `german ${article(de)} ${de.length > 15 ? "long" : ""}` }, de);
const ukrainian = (uk) => h("span", { lang: "uk", class: `ukrainian ${uk.length > 9 ? "long" : ""}` }, uk);
const linkTo = (word) => `#${encodeURIComponent(word.uk)}`;
const outside = (href, ...children) => h("a", { href, target: "_blank", rel: "noopener" }, ...children);
const unsure = () => h("span", { class: "unsure" }, t().unreliableOne);

/** A sign: the Ukrainian word on top, the German word below. */
function sign(word) {
  const above = language === "uk" ? word.standard && `= ${word.standard}` : word.meaning[language];
  const below = word.german_meaning?.[language];
  return h("li", {},
    h("a", { href: linkTo(word), class: `sign ${word.status}` },
      h("span", { class: "sign-top" },
        ukrainian(word.uk),
        above && h("span", { class: "gloss" }, above)),
      h("span", { class: "sign-bottom" },
        german(word.de),
        below && h("span", { class: "gloss" }, h("span", { class: "different" }, below)),
        word.status === "unreliable" && [unsure(), h("span", { class: "reason" }, t().reasons[word.reason])])));
}

/** A line of the board: German departs, Ukrainian arrives. */
function line(word) {
  const own = language === "uk" ? word.standard : word.meaning[language];
  const theirs = word.german_meaning?.[language];
  return h("li", {},
    h("a", { href: linkTo(word), class: `line ${word.status}` },
      german(word.de),
      ukrainian(word.uk),
      h("span", { class: "line-meaning" },
        own ?? h("span", { class: "quiet" }, `EN: ${word.meaning.en}`),
        theirs && h("span", { class: "quiet theirs" }, `${t().inGerman}: ${theirs}`),
        word.status === "unreliable" && h("span", { class: "reason" }, h("b", {}, `${t().unreliableOne}. `), t().reasons[word.reason])),
      h("span", { class: "line-topic quiet" }, data.topics.find(({ id }) => id === word.topic)[language]),
      h("span", { class: `line-status ${word.status === "confirmed" ? "sure" : "unsure"}` }, h("span", {}, word.status === "confirmed" ? t().confirmedOne : t().unreliableOne))));
}

function found(shown) {
  const wanted = plain(query);
  return data.words
    .filter((word) => (!topic || word.topic === topic) && (shown === "all" || (shown === "differs" ? word.german_meaning : word.status === shown)))
    .map((word) => ({ word, points: score(word.text, wanted) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points)
    .map(({ word }) => word);
}

function drawWords() {
  const words = found(show);
  // A search must not look empty when the word is there but not in what is shown.
  const others = plain(query) ? found("all").length - words.length : 0;
  $("count").textContent = words.length || others ? t().count(words.length) : t().none;
  $("others").textContent = t().others(others);
  $("others").hidden = !others;
  $("words").replaceChildren(...words.slice(0, limit).map(look === "sign" ? sign : line));
  $("more").hidden = words.length <= limit;
}

function drawSources() {
  const uses = Object.fromEntries(Object.keys(data.sources).map((id) => [id, data.words.filter((word) => word.sources.some((source) => source.id === id)).length]));
  $("source-list").replaceChildren(...Object.entries(data.sources).map(([id, { short, title, type, reliable, url }]) =>
    h("li", { class: reliable ? "source" : "source weak" },
      h("h3", {}, outside(url, short)),
      h("p", {}, title),
      h("p", { class: "facts" }, h("b", {}, reliable ? t().reliable : t().weak), ` · ${t().types[type]} · ${t().usedBy(uses[id])}`))));
}

function drawBoard() {
  if (!boardWord) return;
  const [before, between, after] = t().arrived;
  const meaning = language === "en" ? `, ${boardWord.meaning.en}` : "";
  $("board-text").replaceChildren(before, h("b", { lang: "de" }, boardWord.de), between, h("a", { lang: "uk", href: linkTo(boardWord) }, boardWord.uk), meaning + after);
}

function anotherWord(animate) {
  const others = boardWords(data.words).filter((word) => word !== boardWord);
  if (!others.length) return;
  boardWord = others[Math.floor(Math.random() * others.length)];
  showOnBoard(boardWord, { animate });
  drawBoard();
}

/** The sentences that show the Ukrainian word, or the ones only for the German word. Stars mark the word. */
function exampleList(word, showsUkrainian) {
  const marked = (text, look) => text.split("*").map((part, index) => (index % 2 ? h("b", { class: look }, part) : part));
  const examples = (word.examples ?? []).filter(({ uk }) => uk.includes("*") === showsUkrainian);
  return examples.length > 0 && h("ul", { class: "examples" }, examples.map(({ uk, de, source }) => {
    const sentences = [h("p", { lang: "uk" }, marked(uk, "example-uk")), h("p", { lang: "de" }, marked(de, article(word.de)))];
    return h("li", {}, showsUkrainian ? sentences : sentences.reverse(), source && h("p", {}, source));
  }));
}

/** Everything known about one word. */
function details(word) {
  const row = (name, ...value) => [h("dt", {}, name), h("dd", {}, ...value)];
  const { en, uk = word.standard, de } = word.meaning;
  const meanings = [en && [t().english, "en", en], uk && [t().ukrainian, "uk", uk], de && [t().german, "de", de]].filter(Boolean);
  const theirs = Object.entries(word.german_meaning ?? {}).map(([code, text]) => [{ en: t().english, uk: t().ukrainian, de: t().german }[code], code, text]);
  const lines = (rows) => rows.map(([name, code, text]) => h("div", {}, h("span", { class: "quiet" }, `${name}: `), h("span", { lang: code }, text)));
  const note = typeof word.note === "object" ? word.note[language] ?? Object.values(word.note)[0] : word.note;
  const route = routeText(language, word.route);
  return [
    h("div", { class: `detail-top ${word.status}` }, h("h2", { lang: "uk", id: "word-title" }, word.uk), german(word.de, "p")),
    h("dl", {},
      row(t().ukMeans, lines(meanings), exampleList(word, true)),
      theirs.length > 0 && row(t().means, lines(theirs), exampleList(word, false)),
      row(t().reliability, word.status === "confirmed" ? t().confirmedOne : [unsure(), ` ${t().reasons[word.reason]}`]),
      route && row(t().origin, route),
      row(t().topic, data.topics.find(({ id }) => id === word.topic)[language]),
      note && row(t().note, note)),
    h("details", { class: "fold" },
      h("summary", {}, t().sources, h("span", { class: "number" }, word.sources.length)),
      h("ul", { class: "cited" }, word.sources.map(({ id, url, says }) =>
        h("li", {}, outside(url ?? data.sources[id].url, data.sources[id].short), !data.sources[id].reliable && h("span", { class: "quiet" }, ` (${t().weak.toLowerCase()})`), says && h("q", { lang: "uk" }, says))))),
    h("p", {}, outside(`https://github.com/${data.repository}/blob/main/words/${word.topic}.yaml?plain=1#L${word.line}`, t().edit)),
  ].flat();
}

/** The small sign takes over when only its own height is left of the big one. */
function shrinkSign() {
  const big = $("word-body").firstElementChild;
  $("small-sign").classList.toggle("shown", $("word").scrollTop > big.offsetHeight - $("small-sign").offsetHeight);
}

/** The address decides what is open: #sources, #дах, or the list. */
function drawPlace() {
  let place = "";
  try { place = decodeURIComponent(location.hash.slice(1)); } catch { /* a broken address shows the list */ }
  const onSources = place === "sources";
  $("words-page").hidden = onSources;
  $("board").hidden = onSources || look !== "board";
  $("sources-page").hidden = !onSources;
  $("to-words").toggleAttribute("aria-current", !onSources);
  $("to-sources").toggleAttribute("aria-current", onSources);
  const word = data?.words.find(({ uk }) => uk === place);
  if (word) {
    $("word-body").replaceChildren(...details(word));
    $("small-sign").className = `${word.status} ${word.uk.length + word.de.length > 22 ? "long" : ""}`;
    $("small-sign").replaceChildren(h("span", { lang: "uk" }, word.uk), german(word.de));
    if (!$("word").open) $("word").showModal();
    $("word").scrollTop = 0;
    shrinkSign();
  } else if ($("word").open) $("word").close();
  document.title = word ? `${word.uk} – ${word.de}` : onSources ? `${t().sources} – ${t().title}` : t().title;
}

function draw() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll("[data-text]")) element.textContent = t()[element.dataset.text];
  for (const element of document.querySelectorAll("[data-label]")) element.setAttribute("aria-label", t()[element.dataset.label]);
  for (const button of document.querySelectorAll("[data-language]")) button.setAttribute("aria-pressed", button.dataset.language === language);
  document.documentElement.dataset.look = look;
  document.querySelector('meta[name="theme-color"]').content = LOOKS[look];
  const other = look === "sign" ? t().toBoard : t().toSign;
  $("look").querySelector("span").textContent = $("look").title = other;
  $("look").setAttribute("aria-label", other);
  const second = language === "uk" ? "de" : "uk";
  $("second-title").textContent = texts[second].title;
  $("second-title").lang = second;
  $("search").placeholder = t().hint;
  if (data) {
    $("intro").textContent = t().intro(data.words.length, data.words.filter(({ status }) => status === "confirmed").length);
    $("topic").replaceChildren(h("option", { value: "" }, t().allTopics), ...data.topics.map((one) => h("option", { value: one.id }, one[language])));
    $("topic").value = topic;
    $("show").replaceChildren(...SHOW.map((value) => h("option", { value }, t()[value])));
    $("show").value = show;
    drawWords();
    drawSources();
    drawBoard();
  }
  drawPlace();
}

/** Keeps the search in the address, so that it can be shared and survives a reload. */
function remember() {
  const now = new URLSearchParams(Object.entries({ lang: language, q: query, topic, show: show === "confirmed" ? "" : show }).filter(([, value]) => value));
  history.replaceState(history.state, "", `?${now}${location.hash}`);
}

function search() {
  limit = PAGE;
  remember();
  drawWords();
  const top = $("words-page").getBoundingClientRect().top;
  if (top < 0) scrollBy(0, top);
}

for (const button of document.querySelectorAll("[data-language]")) {
  button.addEventListener("click", () => {
    language = button.dataset.language;
    save("language", language);
    remember();
    draw();
  });
}
$("look").addEventListener("click", () => {
  look = look === "sign" ? "board" : "sign";
  save("look", look);
  draw();
  if (look === "board" && data) anotherWord(true);
});
$("search").addEventListener("input", (event) => { query = event.target.value; search(); });
$("search").addEventListener("keydown", (event) => { if (event.key === "Enter") event.target.blur(); });
$("search").form.addEventListener("submit", (event) => event.preventDefault());
$("topic").addEventListener("change", (event) => { topic = event.target.value; search(); });
$("show").addEventListener("change", (event) => { show = event.target.value; search(); });
$("others").addEventListener("click", () => {
  $("show").value = show = "all";
  search();
  $("show").focus({ preventScroll: true }); // the button is gone now
});
$("more").addEventListener("click", () => {
  const next = $("words").children.length;
  limit += PAGE;
  drawWords();
  $("words").children[next]?.firstElementChild.focus({ preventScroll: true });
});
$("another").addEventListener("click", () => anotherWord(true));

// Back closes a word that was opened on this page. A word opened from a link has nothing to go back to.
function closeWord() {
  if (openedHere) history.back();
  else {
    history.replaceState(null, "", location.pathname + location.search);
    drawPlace();
  }
  openedHere = false;
}
document.addEventListener("click", (event) => { if (event.target.closest?.('a[href^="#"]')) openedHere = true; });
$("close").addEventListener("click", closeWord);
$("word").addEventListener("scroll", shrinkSign, { passive: true });
// The browser can close it too, for example with Esc. Then the address still names the word.
$("word").addEventListener("close", () => { if (location.hash.length > 1 && location.hash !== "#sources") closeWord(); });
$("word").addEventListener("click", (event) => { if (event.target === $("word")) closeWord(); });
addEventListener("hashchange", drawPlace);

$("search").value = query;
draw();
try {
  const response = await fetch("data.json");
  if (!response.ok) throw new Error(response.status);
  data = await response.json();
  for (const word of data.words) word.text = searchText(word);
  if (!data.topics.some(({ id }) => id === topic)) topic = "";
  $("github").href = `https://github.com/${data.repository}/tree/main/words`;
  $("license").href = `https://github.com/${data.repository}/blob/main/LICENSE`;
  draw();
  anotherWord(false);
} catch (error) {
  console.error(error);
  $("count").textContent = t().failed;
}
