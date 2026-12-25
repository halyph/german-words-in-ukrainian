// The station board: a German word departs, a Ukrainian word arrives.
import { h } from "./dom.js";

const TILES = 7;
const STEPS = TILES + 4;
const LETTERS = { de: "ABCDEFGHIKLMNOPRSTUWZ", uk: "АБВГҐДЕЖЗИІКЛМНОПРСТУФЦЧШ" };
const noun = (word) => word.de.replace(/^(der|die|das) /, "");
const fits = (text) => text.length <= TILES && /^[\p{L}]+$/u.test(text);

/** Short confirmed words that mean the same in both languages. */
export const boardWords = (words) => words.filter((word) => word.status === "confirmed" && !word.german_meaning && !word.standard && fits(noun(word)) && fits(word.uk));

let timer;
export function showOnBoard(word, { animate }) {
  clearInterval(timer);
  let step = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : STEPS;
  const draw = () => {
    for (const [language, text] of [["de", noun(word)], ["uk", word.uk]]) {
      const letters = [...text.toLocaleUpperCase(language)];
      const abc = LETTERS[language];
      const tiles = Array.from({ length: TILES }, (_, place) => (step > place + 3 || step === STEPS ? letters[place] ?? "" : abc[(place * 7 + step * 5) % abc.length]));
      document.querySelector(`#board-${language}`).replaceChildren(...tiles.map((letter) => h("span", {}, letter)));
    }
  };
  draw();
  if (step < STEPS) timer = setInterval(() => { step += 1; draw(); if (step >= STEPS) clearInterval(timer); }, 70);
}
