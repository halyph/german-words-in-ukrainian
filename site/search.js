// Search rules. No page code in here, so the tests can use it.

/** ґ is found by г, ü by u or ue, and capitals and stress marks do not matter. */
export const plain = (text) =>
  text.toLowerCase().replace(/ґ/g, "г").replace(/ß/g, "ss").replace(/[’ʼ`]/g, "'").replace(/й/g, "\u0001").replace(/ї/g, "\u0002")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "й").replace(/\u0002/g, "ї").trim();
/** "крейцер, ґрейцар" is two forms of one word, and "стосувати(ся)" is стосувати and стосуватися. */
export const forms = (text) => [...new Set(text.split(",").flatMap((form) => [form.replace(/\(.*?\)/g, ""), form.replace(/[()]/g, "")]).map((form) => form.trim()).filter(Boolean))];
const umlauts = (text) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");

/** Everything a word can be found by: both words and all their translations. */
export function searchText({ uk, de, standard = "", meaning, german_meaning = {} }) {
  const all = [forms(uk).join(", "), standard, de, ...Object.values(meaning), ...Object.values(german_meaning)].join(" | ");
  return `${plain(all)} | ${plain(umlauts(all))}`;
}

/** Best matches first: the whole word, then the start of a word, then anywhere. No match is 0. */
export function score(text, query) {
  if (!query) return 1;
  const at = text.indexOf(query);
  if (at < 0) return 0;
  const parts = text.split(/[|,;()]/).map((part) => part.trim().replace(/^(der|die|das|to) /, ""));
  if (parts.includes(query)) return 4;
  if (parts.some((part) => part.startsWith(query))) return 3;
  return new RegExp(`(^|[\\s|])${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text) ? 2 : 1;
}
